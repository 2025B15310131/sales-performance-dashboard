# Power BI DAX Measures & Data Model Guide

Use these DAX measures when connecting Power BI Desktop to the cleaned Star Schema (`fact_sales.csv`, `dim_customers.csv`, `dim_products.csv`, `dim_geography.csv`, `dim_date.csv`) or Oracle views (`VW_EXECUTIVE_KPIS`, `VW_REGIONAL_PERFORMANCE`).

---

## Core KPI Measures (8 KPIs)

```dax
Total Sales = SUM(fact_sales[Sales])

Total Cost = SUM(fact_sales[Cost])

Total Profit = SUM(fact_sales[Profit])

Profit Margin % =
DIVIDE([Total Profit], [Total Sales], 0)

Total Orders = DISTINCTCOUNT(fact_sales[Transaction_ID])

Total Units Sold = SUM(fact_sales[Quantity])

Average Order Value =
DIVIDE([Total Sales], [Total Orders], 0)

Return Rate % =
DIVIDE(
    CALCULATE(COUNTROWS(fact_sales), fact_sales[Returned] = "Yes"),
    [Total Orders],
    0
)

Average Customer Rating =
AVERAGE(fact_sales[Customer_Rating])
```

## Time Intelligence & Window Measures

```dax
Sales Previous Month =
CALCULATE([Total Sales], DATEADD(dim_date[Full_Date], -1, MONTH))

MoM Sales Growth % =
DIVIDE([Total Sales] - [Sales Previous Month], [Sales Previous Month], 0)

YTD Sales =
TOTALYTD([Total Sales], dim_date[Full_Date])

Product Sales Rank =
RANKX(ALLSELECTED(dim_products[Product]), [Total Sales], , DESC, DENSE)

Top 10 Product Sales =
IF([Product Sales Rank] <= 10, [Total Sales], BLANK())
```

## Recommended Slicers & Drill-Down Hierarchy
1. **Region Slicer**: `dim_geography[Region]` (North, South, East, West) -> Drill-down to `State` -> `City`
2. **Date / Period Slicer**: `dim_date[Year]` -> `Quarter_Label` -> `Year_Month`
3. **Product Category Slicer**: `dim_products[Product_Category]` -> Drill-down to `Product`
4. **Customer Segment Slicer**: `dim_customers[Customer_Segment]`
5. **Payment & Delivery Slicers**: `fact_sales[Payment_Method]`, `fact_sales[Delivery_Mode]`
