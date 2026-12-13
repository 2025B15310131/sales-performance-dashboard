-- ============================================================================
-- Project 1: Sales Performance Dashboard (Retail & E-Commerce)
-- File: 02_load_data.sql
-- Dialect: Oracle SQL
-- Purpose: Load cleaned Star Schema tables from staging or SQL*Loader CSVs
--          and verify row-count & total-sales reconciliation.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- OPTION A: Load star schema CSVs directly via SQL*Loader (sqlldr)
-- Run from shell:
--   sqlldr userid=user/pass@db control=load_dim_customer.ctl
--   sqlldr userid=user/pass@db control=load_dim_product.ctl
--   sqlldr userid=user/pass@db control=load_dim_geography.ctl
--   sqlldr userid=user/pass@db control=load_dim_date.ctl
--   sqlldr userid=user/pass@db control=load_fact_sales.ctl
--
-- Example SQL*Loader control block (load_stg_retail_sales.ctl):
--   OPTIONS (SKIP=1, DIRECT=TRUE)
--   LOAD DATA INFILE 'data/cleaned/retail_sales_cleaned.csv'
--   INTO TABLE STG_RETAIL_SALES
--   FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
--   (TRANSACTION_ID, CUSTOMER_ID, ORDER_DATE DATE "YYYY-MM-DD",
--    DELIVERY_DATE DATE "YYYY-MM-DD", AGE, GENDER, INCOME, REGION, STATE, CITY,
--    CUSTOMER_SEGMENT, PRODUCT_CATEGORY, PRODUCT, QUANTITY, UNIT_PRICE,
--    DISCOUNT, SALES, COST, PROFIT, PAYMENT_METHOD, DELIVERY_MODE,
--    CUSTOMER_RATING, SATISFACTION_LEVEL, RETURNED, ORDER_YEAR,
--    ORDER_MONTH_NUM, ORDER_MONTH, ORDER_QUARTER, DELIVERY_DAYS,
--    PROFIT_MARGIN_PCT, IS_RETURNED)
-- ----------------------------------------------------------------------------

-- ----------------------------------------------------------------------------
-- OPTION B: Populate Star Schema from STG_RETAIL_SALES (Idempotent MERGE)
-- ----------------------------------------------------------------------------

-- 1. Populate DIM_CUSTOMER
MERGE INTO DIM_CUSTOMER tgt
USING (
    SELECT DISTINCT
        CUSTOMER_ID,
        AGE,
        GENDER,
        INCOME,
        CUSTOMER_SEGMENT
    FROM STG_RETAIL_SALES
) src
ON (tgt.CUSTOMER_ID = src.CUSTOMER_ID)
WHEN MATCHED THEN
    UPDATE SET
        tgt.AGE = src.AGE,
        tgt.GENDER = src.GENDER,
        tgt.INCOME = src.INCOME,
        tgt.CUSTOMER_SEGMENT = src.CUSTOMER_SEGMENT
WHEN NOT MATCHED THEN
    INSERT (CUSTOMER_ID, AGE, GENDER, INCOME, CUSTOMER_SEGMENT)
    VALUES (src.CUSTOMER_ID, src.AGE, src.GENDER, src.INCOME, src.CUSTOMER_SEGMENT);

-- 2. Populate DIM_PRODUCT (deterministic IDs matching Python export)
MERGE INTO DIM_PRODUCT tgt
USING (
    SELECT
        'PROD' || LPAD(99 + ROW_NUMBER() OVER (ORDER BY PRODUCT_CATEGORY, PRODUCT), 3, '0') AS PRODUCT_ID,
        PRODUCT,
        PRODUCT_CATEGORY
    FROM (
        SELECT DISTINCT PRODUCT, PRODUCT_CATEGORY
        FROM STG_RETAIL_SALES
    )
) src
ON (tgt.PRODUCT = src.PRODUCT AND tgt.PRODUCT_CATEGORY = src.PRODUCT_CATEGORY)
WHEN NOT MATCHED THEN
    INSERT (PRODUCT_ID, PRODUCT, PRODUCT_CATEGORY)
    VALUES (src.PRODUCT_ID, src.PRODUCT, src.PRODUCT_CATEGORY);

-- 3. Populate DIM_GEOGRAPHY
MERGE INTO DIM_GEOGRAPHY tgt
USING (
    SELECT
        'GEO' || LPAD(99 + ROW_NUMBER() OVER (ORDER BY REGION, STATE, CITY), 3, '0') AS GEO_ID,
        REGION,
        STATE,
        CITY
    FROM (
        SELECT DISTINCT REGION, STATE, CITY
        FROM STG_RETAIL_SALES
    )
) src
ON (tgt.REGION = src.REGION AND tgt.STATE = src.STATE AND tgt.CITY = src.CITY)
WHEN NOT MATCHED THEN
    INSERT (GEO_ID, REGION, STATE, CITY)
    VALUES (src.GEO_ID, src.REGION, src.STATE, src.CITY);

-- 4. Populate DIM_DATE (dynamically covers MIN(ORDER_DATE) to MAX(ORDER_DATE))
MERGE INTO DIM_DATE tgt
USING (
    SELECT
        TO_NUMBER(TO_CHAR(d, 'YYYYMMDD')) AS DATE_KEY,
        d AS FULL_DATE,
        EXTRACT(YEAR FROM d) AS YEAR,
        TO_NUMBER(TO_CHAR(d, 'Q')) AS QUARTER,
        'Q' || TO_CHAR(d, 'Q') || '-' || TO_CHAR(d, 'YYYY') AS QUARTER_LABEL,
        EXTRACT(MONTH FROM d) AS MONTH_NUM,
        TO_CHAR(d, 'Mon', 'NLS_DATE_LANGUAGE=ENGLISH') AS MONTH_NAME,
        TO_CHAR(d, 'YYYY-MM') AS YEAR_MONTH,
        TO_CHAR(d, 'Dy', 'NLS_DATE_LANGUAGE=ENGLISH') AS DAY_OF_WEEK,
        CASE WHEN TO_CHAR(d, 'DY', 'NLS_DATE_LANGUAGE=ENGLISH') IN ('SAT', 'SUN') THEN 1 ELSE 0 END AS IS_WEEKEND
    FROM (
        SELECT bounds.MIN_DT + LEVEL - 1 AS d
        FROM (SELECT MIN(ORDER_DATE) AS MIN_DT, MAX(ORDER_DATE) AS MAX_DT FROM STG_RETAIL_SALES) bounds
        CONNECT BY LEVEL <= (bounds.MAX_DT - bounds.MIN_DT + 1)
    )
) src
ON (tgt.DATE_KEY = src.DATE_KEY)
WHEN NOT MATCHED THEN
    INSERT (DATE_KEY, FULL_DATE, YEAR, QUARTER, QUARTER_LABEL, MONTH_NUM, MONTH_NAME, YEAR_MONTH, DAY_OF_WEEK, IS_WEEKEND)
    VALUES (src.DATE_KEY, src.FULL_DATE, src.YEAR, src.QUARTER, src.QUARTER_LABEL, src.MONTH_NUM, src.MONTH_NAME, src.YEAR_MONTH, src.DAY_OF_WEEK, src.IS_WEEKEND);

-- 5. Populate FACT_SALES
MERGE INTO FACT_SALES tgt
USING (
    SELECT
        s.TRANSACTION_ID,
        TO_NUMBER(TO_CHAR(s.ORDER_DATE, 'YYYYMMDD')) AS ORDER_DATE_KEY,
        s.ORDER_DATE,
        s.DELIVERY_DATE,
        s.CUSTOMER_ID,
        p.PRODUCT_ID,
        g.GEO_ID,
        s.QUANTITY,
        s.UNIT_PRICE,
        s.DISCOUNT,
        s.SALES,
        s.COST,
        s.PROFIT,
        ROUND((s.PROFIT / NULLIF(s.SALES, 0)) * 100, 2) AS PROFIT_MARGIN_PCT,
        s.PAYMENT_METHOD,
        s.DELIVERY_MODE,
        (s.DELIVERY_DATE - s.ORDER_DATE) AS DELIVERY_DAYS,
        s.CUSTOMER_RATING,
        s.SATISFACTION_LEVEL,
        s.RETURNED,
        CASE WHEN s.RETURNED = 'Yes' THEN 1 ELSE 0 END AS IS_RETURNED
    FROM STG_RETAIL_SALES s
    JOIN DIM_PRODUCT p
      ON p.PRODUCT = s.PRODUCT AND p.PRODUCT_CATEGORY = s.PRODUCT_CATEGORY
    JOIN DIM_GEOGRAPHY g
      ON g.REGION = s.REGION AND g.STATE = s.STATE AND g.CITY = s.CITY
) src
ON (tgt.TRANSACTION_ID = src.TRANSACTION_ID)
WHEN NOT MATCHED THEN
    INSERT (
        TRANSACTION_ID, ORDER_DATE_KEY, ORDER_DATE, DELIVERY_DATE,
        CUSTOMER_ID, PRODUCT_ID, GEO_ID,
        QUANTITY, UNIT_PRICE, DISCOUNT, SALES, COST, PROFIT, PROFIT_MARGIN_PCT,
        PAYMENT_METHOD, DELIVERY_MODE, DELIVERY_DAYS,
        CUSTOMER_RATING, SATISFACTION_LEVEL, RETURNED, IS_RETURNED
    )
    VALUES (
        src.TRANSACTION_ID, src.ORDER_DATE_KEY, src.ORDER_DATE, src.DELIVERY_DATE,
        src.CUSTOMER_ID, src.PRODUCT_ID, src.GEO_ID,
        src.QUANTITY, src.UNIT_PRICE, src.DISCOUNT, src.SALES, src.COST, src.PROFIT, src.PROFIT_MARGIN_PCT,
        src.PAYMENT_METHOD, src.DELIVERY_MODE, src.DELIVERY_DAYS,
        src.CUSTOMER_RATING, src.SATISFACTION_LEVEL, src.RETURNED, src.IS_RETURNED
    );

COMMIT;

-- ----------------------------------------------------------------------------
-- 6. Post-Load Reconciliation Verification (Must match within 0.1%)
-- Expected: 7,000 rows | Total Sales = 76,731,189.27 | Variance = 0.0000%
-- ----------------------------------------------------------------------------
SELECT
    (SELECT COUNT(*) FROM STG_RETAIL_SALES) AS STG_ROW_COUNT,
    (SELECT COUNT(*) FROM FACT_SALES)       AS FACT_ROW_COUNT,
    (SELECT ROUND(SUM(SALES), 2) FROM STG_RETAIL_SALES) AS STG_TOTAL_SALES,
    (SELECT ROUND(SUM(SALES), 2) FROM FACT_SALES)       AS FACT_TOTAL_SALES,
    ROUND(
        ABS((SELECT SUM(SALES) FROM FACT_SALES) - (SELECT SUM(SALES) FROM STG_RETAIL_SALES))
        / NULLIF((SELECT SUM(SALES) FROM STG_RETAIL_SALES), 0) * 100,
        6
    ) AS VARIANCE_PCT
FROM DUAL;
