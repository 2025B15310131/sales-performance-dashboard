-- ============================================================================
-- Project 1: Sales Performance Dashboard (Retail & E-Commerce)
-- File: 03_analytical_queries.sql
-- Dialect: Oracle SQL
-- Purpose: Business intelligence queries demonstrating JOINs, GROUP BY,
--          ROLLUP, and Window Functions (RANK, DENSE_RANK, LAG, Running Sum).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Q1. Executive KPI Summary (Total Sales, Profit, Margin %, Orders, AOV, Returns)
-- ----------------------------------------------------------------------------
SELECT
    COUNT(f.TRANSACTION_ID)                                  AS TOTAL_ORDERS,
    COUNT(DISTINCT f.CUSTOMER_ID)                            AS UNIQUE_CUSTOMERS,
    SUM(f.QUANTITY)                                          AS TOTAL_UNITS_SOLD,
    ROUND(SUM(f.SALES), 2)                                   AS TOTAL_SALES,
    ROUND(SUM(f.COST), 2)                                    AS TOTAL_COST,
    ROUND(SUM(f.PROFIT), 2)                                  AS TOTAL_PROFIT,
    ROUND((SUM(f.PROFIT) / NULLIF(SUM(f.SALES), 0)) * 100, 2) AS PROFIT_MARGIN_PCT,
    ROUND(AVG(f.SALES), 2)                                   AS AVG_ORDER_VALUE,
    ROUND(AVG(f.IS_RETURNED) * 100, 2)                       AS RETURN_RATE_PCT,
    ROUND(AVG(f.CUSTOMER_RATING), 2)                         AS AVG_CUSTOMER_RATING
FROM FACT_SALES f;

-- ----------------------------------------------------------------------------
-- Q2. Top 10 Products by Revenue with Category Share & Window Ranking
-- ----------------------------------------------------------------------------
WITH product_agg AS (
    SELECT
        p.PRODUCT_ID,
        p.PRODUCT,
        p.PRODUCT_CATEGORY,
        COUNT(f.TRANSACTION_ID)                         AS ORDERS,
        SUM(f.QUANTITY)                                 AS UNITS_SOLD,
        ROUND(SUM(f.SALES), 2)                          AS TOTAL_SALES,
        ROUND(SUM(f.PROFIT), 2)                         AS TOTAL_PROFIT,
        ROUND(AVG(f.CUSTOMER_RATING), 2)                AS AVG_RATING,
        ROUND(AVG(f.IS_RETURNED) * 100, 2)              AS RETURN_RATE_PCT,
        RANK() OVER (ORDER BY SUM(f.SALES) DESC)        AS SALES_RANK,
        DENSE_RANK() OVER (
            PARTITION BY p.PRODUCT_CATEGORY
            ORDER BY SUM(f.SALES) DESC
        )                                               AS CATEGORY_RANK,
        ROUND(
            SUM(f.SALES) / SUM(SUM(f.SALES)) OVER () * 100,
            2
        )                                               AS PCT_OF_TOTAL_SALES
    FROM FACT_SALES f
    JOIN DIM_PRODUCT p ON f.PRODUCT_ID = p.PRODUCT_ID
    GROUP BY p.PRODUCT_ID, p.PRODUCT, p.PRODUCT_CATEGORY
)
SELECT *
FROM product_agg
WHERE SALES_RANK <= 10
ORDER BY SALES_RANK;

-- ----------------------------------------------------------------------------
-- Q3. Monthly Sales Trend with MoM Growth % and YTD Cumulative Running Total
-- ----------------------------------------------------------------------------
WITH monthly_sales AS (
    SELECT
        d.YEAR,
        d.MONTH_NUM,
        d.YEAR_MONTH,
        COUNT(f.TRANSACTION_ID) AS ORDERS,
        SUM(f.QUANTITY)         AS UNITS_SOLD,
        ROUND(SUM(f.SALES), 2)  AS MONTHLY_SALES,
        ROUND(SUM(f.PROFIT), 2) AS MONTHLY_PROFIT
    FROM FACT_SALES f
    JOIN DIM_DATE d ON f.ORDER_DATE_KEY = d.DATE_KEY
    GROUP BY d.YEAR, d.MONTH_NUM, d.YEAR_MONTH
)
SELECT
    YEAR,
    YEAR_MONTH,
    ORDERS,
    UNITS_SOLD,
    MONTHLY_SALES,
    MONTHLY_PROFIT,
    LAG(MONTHLY_SALES) OVER (ORDER BY YEAR_MONTH) AS PREV_MONTH_SALES,
    ROUND(
        (MONTHLY_SALES - LAG(MONTHLY_SALES) OVER (ORDER BY YEAR_MONTH))
        / NULLIF(LAG(MONTHLY_SALES) OVER (ORDER BY YEAR_MONTH), 0) * 100,
        2
    ) AS MOM_GROWTH_PCT,
    SUM(MONTHLY_SALES) OVER (
        PARTITION BY YEAR
        ORDER BY MONTH_NUM
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS YTD_CUMULATIVE_SALES
FROM monthly_sales
ORDER BY YEAR_MONTH;

-- ----------------------------------------------------------------------------
-- Q4. Regional & State Drilldown using ROLLUP and Window Share
-- ----------------------------------------------------------------------------
SELECT
    NVL(g.REGION, 'ALL REGIONS') AS REGION,
    NVL(g.STATE, 'REGION SUBTOTAL') AS STATE,
    COUNT(f.TRANSACTION_ID) AS ORDERS,
    SUM(f.QUANTITY) AS UNITS_SOLD,
    ROUND(SUM(f.SALES), 2) AS TOTAL_SALES,
    ROUND(SUM(f.PROFIT), 2) AS TOTAL_PROFIT,
    ROUND((SUM(f.PROFIT) / NULLIF(SUM(f.SALES), 0)) * 100, 2) AS PROFIT_MARGIN_PCT,
    ROUND(AVG(f.IS_RETURNED) * 100, 2) AS RETURN_RATE_PCT
FROM FACT_SALES f
JOIN DIM_GEOGRAPHY g ON f.GEO_ID = g.GEO_ID
GROUP BY ROLLUP (g.REGION, g.STATE)
ORDER BY g.REGION NULLS LAST, TOTAL_SALES DESC;

-- ----------------------------------------------------------------------------
-- Q5. Customer Segment & Category Cross-Performance with Segment Rank
-- ----------------------------------------------------------------------------
SELECT
    c.CUSTOMER_SEGMENT,
    p.PRODUCT_CATEGORY,
    COUNT(f.TRANSACTION_ID) AS ORDERS,
    COUNT(DISTINCT c.CUSTOMER_ID) AS UNIQUE_CUSTOMERS,
    ROUND(SUM(f.SALES), 2) AS TOTAL_SALES,
    ROUND(SUM(f.PROFIT), 2) AS TOTAL_PROFIT,
    ROUND(AVG(f.SALES), 2) AS AVG_ORDER_VALUE,
    RANK() OVER (
        PARTITION BY c.CUSTOMER_SEGMENT
        ORDER BY SUM(f.SALES) DESC
    ) AS CATEGORY_RANK_IN_SEGMENT
FROM FACT_SALES f
JOIN DIM_CUSTOMER c ON f.CUSTOMER_ID = c.CUSTOMER_ID
JOIN DIM_PRODUCT  p ON f.PRODUCT_ID  = p.PRODUCT_ID
GROUP BY c.CUSTOMER_SEGMENT, p.PRODUCT_CATEGORY
ORDER BY c.CUSTOMER_SEGMENT, CATEGORY_RANK_IN_SEGMENT;

-- ----------------------------------------------------------------------------
-- Q6. Payment Method & Delivery Mode SLA / Return Risk Analysis
-- ----------------------------------------------------------------------------
SELECT
    f.PAYMENT_METHOD,
    f.DELIVERY_MODE,
    COUNT(f.TRANSACTION_ID) AS ORDERS,
    ROUND(SUM(f.SALES), 2) AS TOTAL_SALES,
    ROUND(AVG(f.DELIVERY_DAYS), 2) AS AVG_DELIVERY_DAYS,
    ROUND(AVG(f.IS_RETURNED) * 100, 2) AS RETURN_RATE_PCT,
    ROUND(AVG(f.CUSTOMER_RATING), 2) AS AVG_RATING
FROM FACT_SALES f
GROUP BY f.PAYMENT_METHOD, f.DELIVERY_MODE
ORDER BY TOTAL_SALES DESC;

-- ----------------------------------------------------------------------------
-- Q7. Top 10 High-Value Customers (RFM-Style Ranking)
-- ----------------------------------------------------------------------------
SELECT *
FROM (
    SELECT
        c.CUSTOMER_ID,
        c.CUSTOMER_SEGMENT,
        c.GENDER,
        c.AGE,
        COUNT(f.TRANSACTION_ID) AS TOTAL_ORDERS,
        SUM(f.QUANTITY)         AS TOTAL_UNITS,
        ROUND(SUM(f.SALES), 2)  AS LIFETIME_SALES,
        ROUND(SUM(f.PROFIT), 2) AS LIFETIME_PROFIT,
        MAX(f.ORDER_DATE)       AS LAST_ORDER_DATE,
        DENSE_RANK() OVER (ORDER BY SUM(f.SALES) DESC) AS CUSTOMER_RANK
    FROM FACT_SALES f
    JOIN DIM_CUSTOMER c ON f.CUSTOMER_ID = c.CUSTOMER_ID
    GROUP BY c.CUSTOMER_ID, c.CUSTOMER_SEGMENT, c.GENDER, c.AGE
)
WHERE CUSTOMER_RANK <= 10
ORDER BY CUSTOMER_RANK;
