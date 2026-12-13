# Star Schema Data Warehouse Design

## Architecture Overview
To optimize analytical queries in Oracle SQL, Power BI, and the web dashboard, the cleaned dataset (`7,000` transactions) is modeled as a **Star Schema** centered on `FACT_SALES` at the **transaction line grain** (`1 row = 1 unique Transaction_ID`), joined to 4 conformed dimension tables.

## Entity-Relationship / Star Schema Diagram

```mermaid
erDiagram
    FACT_SALES ||--o{ DIM_DATE : "ORDER_DATE_KEY -> DATE_KEY"
    FACT_SALES }o--|| DIM_CUSTOMER : "CUSTOMER_ID"
    FACT_SALES }o--|| DIM_PRODUCT : "PRODUCT_ID"
    FACT_SALES }o--|| DIM_GEOGRAPHY : "GEO_ID"

    FACT_SALES {
        VARCHAR2 TRANSACTION_ID PK
        NUMBER ORDER_DATE_KEY FK
        DATE ORDER_DATE
        DATE DELIVERY_DATE
        VARCHAR2 CUSTOMER_ID FK
        VARCHAR2 PRODUCT_ID FK
        VARCHAR2 GEO_ID FK
        NUMBER QUANTITY
        NUMBER UNIT_PRICE
        NUMBER DISCOUNT
        NUMBER SALES
        NUMBER COST
        NUMBER PROFIT
        NUMBER PROFIT_MARGIN_PCT
        VARCHAR2 PAYMENT_METHOD
        VARCHAR2 DELIVERY_MODE
        NUMBER DELIVERY_DAYS
        NUMBER CUSTOMER_RATING
        VARCHAR2 SATISFACTION_LEVEL
        VARCHAR2 RETURNED
        NUMBER IS_RETURNED
    }

    DIM_CUSTOMER {
        VARCHAR2 CUSTOMER_ID PK
        NUMBER AGE
        VARCHAR2 GENDER
        NUMBER INCOME
        VARCHAR2 CUSTOMER_SEGMENT
    }

    DIM_PRODUCT {
        VARCHAR2 PRODUCT_ID PK
        VARCHAR2 PRODUCT
        VARCHAR2 PRODUCT_CATEGORY
    }

    DIM_GEOGRAPHY {
        VARCHAR2 GEO_ID PK
        VARCHAR2 REGION
        VARCHAR2 STATE
        VARCHAR2 CITY
    }

    DIM_DATE {
        NUMBER DATE_KEY PK
        DATE FULL_DATE
        NUMBER YEAR
        NUMBER QUARTER
        VARCHAR2 QUARTER_LABEL
        NUMBER MONTH_NUM
        VARCHAR2 MONTH_NAME
        VARCHAR2 YEAR_MONTH
        VARCHAR2 DAY_OF_WEEK
        NUMBER IS_WEEKEND
    }
```

## Table Cardinality & Grain Summary

| Table | Role | Grain | Row Count | CSV Artifact |
|---|---|---|---|---|
| `FACT_SALES` | Fact | 1 row per unique `Transaction_ID` | **7,000** | `data/cleaned/fact_sales.csv` |
| `DIM_CUSTOMER` | Dimension | 1 row per unique `Customer_ID` | **1,576** | `data/cleaned/dim_customers.csv` |
| `DIM_PRODUCT` | Dimension | 1 row per SKU (`Product`, `Product_Category`) | **25** | `data/cleaned/dim_products.csv` |
| `DIM_GEOGRAPHY` | Dimension | 1 row per `Region` → `State` → `City` | **48** | `data/cleaned/dim_geography.csv` |
| `DIM_DATE` | Dimension | 1 row per calendar day (2023-01-01 to 2024-12-31) | **731** | `data/cleaned/dim_date.csv` |
