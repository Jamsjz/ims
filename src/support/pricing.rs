use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct ResolvedTax {
    pub schema_id: i64,
    pub name: String,
    pub kind: String,
    pub value: i64,
}

#[derive(Clone, Debug, PartialEq)]
pub struct LineInput {
    pub product_id: i64,
    pub name: String,
    pub unit_price_paisa: i64,
    pub unit_cost_paisa: i64,
    pub qty: i64,
    pub item_discount_kind: String,
    pub item_discount_value: i64,
    pub taxes: Vec<ResolvedTax>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct TaxShare {
    pub schema_id: i64,
    pub name: String,
    pub kind: String,
    pub rate_or_amount: i64,
    pub amount_paisa: i64,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct PricedLine {
    pub product_id: i64,
    pub name: String,
    pub unit_price_paisa: i64,
    pub unit_cost_paisa: i64,
    pub qty: i64,
    pub gross_paisa: i64,
    pub discount_paisa: i64,
    pub tax_paisa: i64,
    pub net_paisa: i64,
    pub cost_paisa: i64,
    pub profit_paisa: i64,
    pub tax_breakdown: Vec<TaxShare>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct PricedSale {
    pub lines: Vec<PricedLine>,
    pub gross_total: i64,
    pub discount_total: i64,
    pub tax_total: i64,
    pub net_total: i64,
    pub cost_total: i64,
    pub profit_total: i64,
}

fn round_div(numer: i128, denom: i128) -> i64 {
    if denom == 0 {
        return 0;
    }
    let q = numer / denom;
    let r = numer % denom;
    let adj = if r.abs() * 2 >= denom.abs() {
        if (numer >= 0) == (denom >= 0) { 1 } else { -1 }
    } else {
        0
    };
    (q + adj) as i64
}

fn distribute(total: i64, weights: &[i64]) -> Vec<i64> {
    let sum: i128 = weights.iter().map(|w| *w as i128).sum();
    if sum <= 0 || total == 0 {
        return vec![0; weights.len()];
    }
    let mut out: Vec<i64> = weights
        .iter()
        .map(|w| round_div(total as i128 * *w as i128, sum))
        .collect();
    let mut diff = total - out.iter().sum::<i64>();
    let mut order: Vec<usize> = (0..weights.len()).collect();
    order.sort_by_key(|&i| -(weights[i] as i128));
    let mut idx = 0;
    while diff != 0 && !order.is_empty() {
        let i = order[idx % order.len()];
        if diff > 0 {
            out[i] += 1;
            diff -= 1;
        } else if out[i] > 0 {
            out[i] -= 1;
            diff += 1;
        }
        idx += 1;
        if idx > weights.len() * 4 + 4 {
            break;
        }
    }
    out
}

pub fn price_sale(
    lines: &[LineInput],
    bill_discount_kind: &str,
    bill_discount_value: i64,
    flat_tax_discountable: bool,
) -> PricedSale {
    let grosses: Vec<i64> = lines.iter().map(|l| l.unit_price_paisa * l.qty).collect();
    let item_discounts: Vec<i64> = lines
        .iter()
        .zip(&grosses)
        .map(|(l, gross)| {
            let d = match l.item_discount_kind.as_str() {
                "percent" => round_div(*gross as i128 * l.item_discount_value as i128, 10000),
                "amount" => l.item_discount_value * l.qty,
                _ => 0,
            };
            d.clamp(0, *gross)
        })
        .collect();
    let after_item: Vec<i64> = grosses.iter().zip(&item_discounts).map(|(g, d)| g - d).collect();
    let after_item_total: i64 = after_item.iter().sum();
    let bill_discount = match bill_discount_kind {
        "percent" => round_div(after_item_total as i128 * bill_discount_value as i128, 10000),
        "amount" => bill_discount_value,
        _ => 0,
    }
    .clamp(0, after_item_total);
    let bill_shares = distribute(bill_discount, &after_item);

    let mut priced = Vec::new();
    for (i, l) in lines.iter().enumerate() {
        let gross = grosses[i];
        let discount = item_discounts[i] + bill_shares[i];
        let discounted_gross = gross - discount;

        let flat_raw: Vec<i64> = l
            .taxes
            .iter()
            .filter(|t| t.kind == "flat")
            .map(|t| t.value * l.qty)
            .collect();
        let flat_raw_total: i64 = flat_raw.iter().sum();
        let flat_total = if flat_tax_discountable && gross > 0 {
            round_div(flat_raw_total as i128 * discounted_gross as i128, gross as i128)
        } else {
            flat_raw_total
        }
        .min(discounted_gross)
        .max(0);
        let flat_shares = distribute(flat_total, &flat_raw);

        let pct_rate_sum: i64 = l.taxes.iter().filter(|t| t.kind == "percent").map(|t| t.value).sum();
        let pct_base = (discounted_gross - flat_total).max(0);
        let pct_total = if pct_rate_sum > 0 {
            round_div(pct_base as i128 * pct_rate_sum as i128, 10000 + pct_rate_sum as i128)
        } else {
            0
        };
        let pct_weights: Vec<i64> = l
            .taxes
            .iter()
            .filter(|t| t.kind == "percent")
            .map(|t| t.value)
            .collect();
        let pct_shares = distribute(pct_total, &pct_weights);

        let mut breakdown = Vec::new();
        let mut fi = 0;
        let mut pi = 0;
        for t in &l.taxes {
            let amount = if t.kind == "flat" {
                let a = flat_shares[fi];
                fi += 1;
                a
            } else {
                let a = pct_shares[pi];
                pi += 1;
                a
            };
            breakdown.push(TaxShare {
                schema_id: t.schema_id,
                name: t.name.clone(),
                kind: t.kind.clone(),
                rate_or_amount: t.value,
                amount_paisa: amount,
            });
        }
        let tax_total = flat_total + pct_total;
        let net = discounted_gross - tax_total;
        let cost = l.unit_cost_paisa * l.qty;
        priced.push(PricedLine {
            product_id: l.product_id,
            name: l.name.clone(),
            unit_price_paisa: l.unit_price_paisa,
            unit_cost_paisa: l.unit_cost_paisa,
            qty: l.qty,
            gross_paisa: gross,
            discount_paisa: discount,
            tax_paisa: tax_total,
            net_paisa: net,
            cost_paisa: cost,
            profit_paisa: net - cost,
            tax_breakdown: breakdown,
        });
    }
    let sum = |f: &dyn Fn(&PricedLine) -> i64| priced.iter().map(f).sum::<i64>();
    PricedSale {
        gross_total: sum(&|l| l.gross_paisa),
        discount_total: sum(&|l| l.discount_paisa),
        tax_total: sum(&|l| l.tax_paisa),
        net_total: sum(&|l| l.net_paisa),
        cost_total: sum(&|l| l.cost_paisa),
        profit_total: sum(&|l| l.profit_paisa),
        lines: priced,
    }
}

pub fn fiscal_year_for(year: i64, month: u32, day: u32) -> i64 {
    if month > 7 || (month == 7 && day >= 16) {
        year + 57
    } else {
        year + 56
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn vat() -> ResolvedTax {
        ResolvedTax {
            schema_id: 1,
            name: "VAT".into(),
            kind: "percent".into(),
            value: 1300,
        }
    }

    #[test]
    fn percent_tax_backs_out_of_discounted_gross() {
        let lines = vec![LineInput {
            product_id: 1,
            name: "A".into(),
            unit_price_paisa: 1130,
            unit_cost_paisa: 800,
            qty: 1,
            item_discount_kind: "amount".into(),
            item_discount_value: 130,
            taxes: vec![vat()],
        }];
        let sale = price_sale(&lines, "none", 0, false);
        assert_eq!(sale.lines[0].tax_paisa, 115);
        assert_eq!(sale.lines[0].net_paisa, 885);
        assert_eq!(sale.lines[0].profit_paisa, 85);
    }

    #[test]
    fn flat_tax_ignores_discount_unless_setting_allows() {
        let flat = ResolvedTax {
            schema_id: 2,
            name: "Levy".into(),
            kind: "flat".into(),
            value: 50,
        };
        let mk = || {
            vec![LineInput {
                product_id: 1,
                name: "A".into(),
                unit_price_paisa: 1000,
                unit_cost_paisa: 0,
                qty: 2,
                item_discount_kind: "percent".into(),
                item_discount_value: 1000,
                taxes: vec![flat.clone(), vat()],
            }]
        };
        let fixed = price_sale(&mk(), "none", 0, false);
        assert_eq!(fixed.lines[0].tax_breakdown[0].amount_paisa, 100);
        let dyn_sale = price_sale(&mk(), "none", 0, true);
        assert_eq!(dyn_sale.lines[0].tax_breakdown[0].amount_paisa, 90);
    }

    #[test]
    fn bill_discount_distributes_exactly() {
        let lines = vec![
            LineInput {
                product_id: 1,
                name: "A".into(),
                unit_price_paisa: 333,
                unit_cost_paisa: 0,
                qty: 1,
                item_discount_kind: "none".into(),
                item_discount_value: 0,
                taxes: vec![],
            },
            LineInput {
                product_id: 2,
                name: "B".into(),
                unit_price_paisa: 333,
                unit_cost_paisa: 0,
                qty: 1,
                item_discount_kind: "none".into(),
                item_discount_value: 0,
                taxes: vec![],
            },
            LineInput {
                product_id: 3,
                name: "C".into(),
                unit_price_paisa: 334,
                unit_cost_paisa: 0,
                qty: 1,
                item_discount_kind: "none".into(),
                item_discount_value: 0,
                taxes: vec![],
            },
        ];
        let sale = price_sale(&lines, "amount", 100, false);
        assert_eq!(sale.discount_total, 100);
        assert_eq!(sale.net_total, 900);
    }
}
