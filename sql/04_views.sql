-- ============================================================================
-- Project 1: Sales Performance Dashboard (Retail & E-Commerce)
-- File: 04_views.sql
-- Dialect: Oracle SQL
-- Purpose: Production BI reporting views consumed by Power BI / dashboards
-- ============================================================================

-- 1. Executive KPI Summary View
CREATE OR REPLACE VIEW VW_EXECUTIVE_KPIS AS
SELECT
    COUNT(TRANSACTION_ID)                                   AS TOTAL_ORDERS,
    COUNT(DISTINCT CUSTOMER_ID)                             AS UNIQUE_CUSTOMERS,
    SUM(QUANTITY)                                           AS TOTAL_UNITS,
    ROUND(SUM(SALES), 2)                                    AS TOTAL_SALES,
    ROUND(SUM(COST), 2)                                     AS TOTAL_COST,
    ROUND(SUM(PROFIT), 2)                                   AS TOTAL_PROFIT,
    ROUND((SUM(PROFIT) / NULLIF(SUM(SALES), 0)) * 100, 2)   AS PROFIT_MARGIN_PCT,
    ROUND(AVG(SALES), 2)                                    AS AVG_ORDER_VALUE,
    ROUND(AVG(IS_RETURNED) * 100, 2)                        AS RETURN_RATE_PCT,
    ROUND(AVG(CUSTOMER_RATING), 2)                          AS AVG_RATING
FROM FACT_SALES;

-- 2. Monthly Sales Trend View (with MoM % and Cumulative YTD)
CREATE OR REPLACE VIEW VW_MONTHLY_SALES_TREND AS
WITH m AS (
    SELECT
        d.YEAR,
        d.QUARTER_LABEL,
        d.MONTH_NUM,
        d.YEAR_MONTH,
        COUNT(f.TRANSACTION_ID) AS ORDERS,
        SUM(f.QUANTITY)         AS UNITS_SOLD,
        ROUND(SUM(f.SALES), 2)  AS SALES,
        ROUND(SUM(f.PROFIT), 2) AS PROFIT
    FROM FACT_SALES f
    JOIN DIM_DATE d ON f.ORDER_DATE_KEY = d.DATE_KEY
    GROUP BY d.YEAR, d.QUARTER_LABEL, d.MONTH_NUM, d.YEAR_MONTH
)
SELECT
    YEAR,
    QUARTER_LABEL,
    MONTH_NUM,
    YEAR_MONTH,
    ORDERS,
    UNITS_SOLD,
    SALES,
    PROFIT,
    ROUND((PROFIT / NULLIF(SALES, 0)) * 100, 2) AS PROFIT_MARGIN_PCT,
    ROUND(
        (SALES - LAG(SALES) OVER (ORDER BY YEAR_MONTH))
        / NULLIF(LAG(SALES) OVER (ORDER BY YEAR_MONTH), 0) * 100,
        2
    ) AS MOM_GROWTH_PCT,
    SUM(SALES) OVER (
        PARTITION BY YEAR
        ORDER BY MONTH_NUM
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS YTD_RUNNING_SALES
FROM m;

-- 3. Top 10 Products View
CREATE OR REPLACE VIEW VW_TOP_10_PRODUCTS AS
SELECT *
FROM (
    SELECT
        p.PRODUCT_ID,
        p.PRODUCT,
        p.PRODUCT_CATEGORY,
        COUNT(f.TRANSACTION_ID)                  AS ORDERS,
        SUM(f.QUANTITY)                          AS UNITS_SOLD,
        ROUND(SUM(f.SALES), 2)                   AS TOTAL_SALES,
        ROUND(SUM(f.PROFIT), 2)                  AS TOTAL_PROFIT,
        ROUND((SUM(f.PROFIT) / NULLIF(SUM(f.SALES), 0)) * 100, 2) AS PROFIT_MARGIN_PCT,
        ROUND(AVG(f.CUSTOMER_RATING), 2)         AS AVG_RATING,
        ROUND(AVG(f.IS_RETURNED) * 100, 2)       AS RETURN_RATE_PCT,
        RANK() OVER (ORDER BY SUM(f.SALES) DESC) AS SALES_RANK
    FROM FACT_SALES f
    JOIN DIM_PRODUCT p ON f.PRODUCT_ID = p.PRODUCT_ID
    GROUP BY p.PRODUCT_ID, p.PRODUCT, p.PRODUCT_CATEGORY
)
WHERE SALES_RANK <= 10;

-- 4. Regional & Category Performance View
CREATE OR REPLACE VIEW VW_REGIONAL_PERFORMANCE AS
SELECT
    g.REGION,
    g.STATE,
    g.CITY,
    p.PRODUCT_CATEGORY,
    c.CUSTOMER_SEGMENT,
    d.YEAR,
    d.YEAR_MONTH,
    COUNT(f.TRANSACTION_ID) AS ORDERS,
    SUM(f.QUANTITY)         AS UNITS_SOLD,
    ROUND(SUM(f.SALES), 2)  AS TOTAL_SALES,
    ROUND(SUM(f.PROFIT), 2) AS TOTAL_PROFIT,
    ROUND(AVG(f.IS_RETURNED) * 100, 2) AS RETURN_RATE_PCT,
    ROUND(AVG(f.CUSTOMER_RATING), 2)   AS AVG_RATING
FROM FACT_SALES f
JOIN DIM_GEOGRAPHY g ON f.GEO_ID      = g.GEO_ID
JOIN DIM_PRODUCT   p ON f.PRODUCT_ID  = p.PRODUCT_ID
JOIN DIM_CUSTOMER  c ON f.CUSTOMER_ID = c.CUSTOMER_ID
JOIN DIM_DATE      d ON f.ORDER_DATE_KEY = d.DATE_KEY
GROUP BY
    g.REGION, g.STATE, g.CITY,
    p.PRODUCT_CATEGORY, c.CUSTOMER_SEGMENT,
    d.YEAR, d.YEAR_MONTH;

-- 5. Data Reconciliation View (Staging vs Star Schema)
CREATE OR REPLACE VIEW VW_DATA_RECONCILIATION AS
SELECT
    'STG_RETAIL_SALES' AS LAYER,
    COUNT(*) AS ROW_COUNT,
    ROUND(SUM(SALES), 2) AS TOTAL_SALES,
    ROUND(SUM(PROFIT), 2) AS TOTAL_PROFIT,
    SUM(QUANTITY) AS TOTAL_UNITS
FROM STG_RETAIL_SALES
UNION ALL
SELECT
    'FACT_SALES (STAR SCHEMA)' AS LAYER,
    COUNT(*) AS ROW_COUNT,
    ROUND(SUM(SALES), 2) AS TOTAL_SALES,
    ROUND(SUM(PROFIT), 2) AS TOTAL_PROFIT,
    SUM(QUANTITY) AS TOTAL_UNITS
FROM FACT_SALES;
