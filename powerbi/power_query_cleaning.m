// Power Query (M) Script matching scripts/clean_sales_data.py
// Reconciles 7,084 raw CSV rows -> 7,000 deduplicated transactions (Total Sales = 76,731,189.27)
let
    Source = Csv.Document(
        File.Contents("data/raw/retail_customer_sales_dataset.csv"),
        [Delimiter=",", Columns=24, Encoding=65001, QuoteStyle=QuoteStyle.None]
    ),
    PromotedHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),

    // 1. Standardize Region typos and casing
    TrimmedText = Table.TransformColumns(PromotedHeaders, {
        {"Region", each Text.Trim(_), type text},
        {"Gender", each Text.Trim(_), type text}
    }),
    NormalizedRegion = Table.TransformColumns(TrimmedText, {
        {"Region", each
            let r = Text.Lower(_) in
            if r = "north" or r = "nort" then "North"
            else if r = "south" or r = "sth" then "South"
            else if r = "east" then "East"
            else if r = "west" then "West"
            else _,
         type text}
    }),

    // 2. Standardize Gender casing & abbreviations
    NormalizedGender = Table.TransformColumns(NormalizedRegion, {
        {"Gender", each
            let g = Text.Lower(_) in
            if g = "m" or g = "male" then "Male"
            else if g = "f" or g = "female" then "Female"
            else _,
         type text}
    }),

    // 3. Parse mixed date formats safely
    ParsedDates = Table.TransformColumns(NormalizedGender, {
        {"Order_Date", each try Date.FromText(_, "en-GB") otherwise Date.FromText(_, "en-US"), type date},
        {"Delivery_Date", each try Date.FromText(_, "en-GB") otherwise try Date.FromText(_, "en-US") otherwise null, type nullable date}
    }),

    // 4. Cast numeric columns
    TypedTable = Table.TransformColumnTypes(ParsedDates, {
        {"Age", Int64.Type}, {"Income", type number}, {"Quantity", Int64.Type},
        {"Unit_Price", type number}, {"Discount", type number},
        {"Sales", type number}, {"Cost", type number}, {"Profit", type number},
        {"Customer_Rating", type number}
    }),

    // 5. Deduplicate by Transaction_ID (removes 84 duplicate rows)
    Deduplicated = Table.Distinct(TypedTable, {"Transaction_ID"})
in
    Deduplicated
