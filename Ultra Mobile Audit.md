# Ultra Mobile – Design Audit

Audited: Ultra Quick Pay in `QPAY POS.html` (ultra-pay.jsx), against UltraMobile-Design-Checklist.md.

## Summary

| Status | Count |
|---|---|
| ✅ Present | 45 |
| ⚠️ Different | 54 |
| ❌ Missing | 51 |
| ➕ Extra | 15 |
| **Total checklist items** | 150 |

## Every item

| ID | Status | Note |
|---|---|---|
| A1 | ⚠️ | Shown inside the QPAY POS shell (sidebar + top bar), not the SPIFD header/navy menu |
| A2 | ⚠️ | Uses the older 253×108 logo file, not ultra-mobile-logo-current-400x180.png |
| A3 | ✅ |  |
| A4 | ⚠️ | Right column is the shared POS cart, not an Ultra "Purchase Details" card |
| A5 | ✅ |  |
| A6 | ⚠️ | Has Brand info / Looking up / Receipt Retrieval; missing "Logging in into our system..." and "Performing Order Payment." |
| A7 | ✅ |  |
| A8 | ✅ |  |
| A9 | ✅ |  |
| A10 | ❌ | No SPIFD banner |
| B1.1 | ⚠️ | Title is "Quick Pay", not "Subscriber Lookup" |
| B2.1 | ⚠️ | Two fields (enter + confirm) with keypad; label "Enter phone number" |
| B2.2 | ⚠️ | No Submit button; lookup runs automatically when both fields match, then "Continue to payment" |
| B2.3 | ⚠️ | Enter continues to the Pay step instead of submitting a lookup |
| B2.4 | ❌ | Clear was removed |
| B2.5 | ❌ | No "Wireless Number is required" error |
| B2.6 | ❌ | No "Wireless Number must be valid" error |
| B3.1 | ❌ | Cancel Order removed |
| B3.2 | ⚠️ | Shared POS cart empty state, not "No Items in Cart" |
| B3.3 | ✅ |  |
| B4.1 | ⚠️ | Sections are split across a 2nd step (Phone → Pay) instead of appearing on one page |
| B4.2 | ❌ | Panels are not collapsible |
| B5.1 | ✅ |  |
| B5.2 | ⚠️ | Hidden only when missing; a $0 balance would show "$0.00" |
| B5.3 | ✅ |  |
| B5.4 | ⚠️ | Label "Plan" instead of "Subscriber Plan Name" |
| B5.5 | ✅ |  |
| B5.6 | ⚠️ | Label "Next Month Renewal" instead of "Next Month Renewal Status" |
| B5.7 | ✅ |  |
| B5.8 | ✅ |  |
| B5.9 | ✅ |  |
| B5.10 | ✅ |  |
| B5.11 | ✅ |  |
| B5.12 | ❌ | Main mockup shows Account Balance + Account Status (sample data), not the real 5-item state |
| B5.12a | ⚠️ | Balance version exists, but balance-only / status-only cases are not shown |
| B5.13 | ⚠️ | Renamed labels: "Number", "Plan", "Next Month Renewal", "Saldo de cuenta"… |
| B5.14 | ✅ |  |
| B5.15 | ❌ | Uses made-up products (500MB/12GB/24GB/Unlimited, Wallet $3–$100) instead of "Ultra Wallet $2.50-$100" |
| B6.1 | ⚠️ | Product cards instead of a "Select Product" dropdown |
| B6.2 | ⚠️ | Custom "No products available…" message instead of the dropdown's "No data available" |
| B6.3 | ⚠️ | "Amount to pay" tiles instead of an "Enter Amount" field with $ prefix |
| B6.4 | ⚠️ | Fixed price shown as a "Plan price" tile, not a read-only Enter Amount field |
| B6.5 | ✅ |  |
| B6.6 | ⚠️ | Single hint "Min · Max · Cap $2000" instead of "Min amount $X" left / "Max amount $Y" right |
| B6.7 | ⚠️ | Error shows $ ("between $3.00 and $100.00"); should be plain numbers |
| B6.8 | ✅ |  |
| B6.9 | ⚠️ | Labels differ: "Product Selection" tiles, "Amount to pay", "Ultra Mobile Service Payment", "Due today" |
| B6.10 | ⚠️ | Has Minimum / Maximum / Other amount buttons |
| B7.1 | ✅ |  |
| B7.2 | ✅ |  |
| B7.3 | ✅ |  |
| B7.4 | ✅ |  |
| B8.1 | ⚠️ | Opens a dialog; doesn't toggle Show/Hide |
| B8.2 | ❌ | Cancel Order removed |
| B9.1 | ✅ |  |
| B9.2 | ⚠️ | Brand column missing |
| B9.3 | ✅ |  |
| B9.4 | ⚠️ | Prev/Next pager, no "Items per page" |
| B9.5 | ✅ |  |
| B9.6 | ⚠️ | Title and texts are translated to Spanish |
| B9.7 | ⚠️ | In a dialog, not inline below the Policy card |
| B10.1 | ⚠️ | Inline alert box instead of a red toast |
| B10.2 | ❌ | Not represented |
| B10.3 | ❌ | Not represented (going back resets the product) |
| C1.1 | ⚠️ | Shared POS cart, not "Purchase Details" |
| C1.2 | ⚠️ | Cart empty state text differs |
| C1.3 | ⚠️ | Summary in main column: "Ultra Mobile Service Payment / Fee / Due today" |
| C1.4 | ✅ |  |
| C1.5 | ⚠️ | Fixed fee only; variable-fee recalculation not represented |
| C1.6 | ✅ |  |
| C1.7 | ⚠️ | "Add to cart" disabled instead of Make Payment / Submit order disabled |
| C2.1 | ⚠️ | Handled by POS cart, not revealed in Ultra card after policy tick |
| C2.2 | ⚠️ | POS cart payment picker, not a "Payment Method" dropdown |
| C2.3 | ❌ | Cash-only variant not shown |
| C2.4 | ⚠️ | POS cart methods, not exactly Cash / Debit Card / Credit |
| C2.5 | ❌ | Not shown |
| C2.6 | ⚠️ | POS cart cash entry; not verified against this rule |
| C2.7 | ⚠️ | POS cart card flow; not verified against this rule |
| C2.8 | ⚠️ | POS cart terminal picker |
| C2.9 | ❌ | Amount Received errors not shown |
| C2.10 | ⚠️ | POS cart "Charge" button, not green "Make Payment" |
| C2.11 | ⚠️ | POS cart enable rules |
| C2.12 | ❌ | Not shown |
| C3.1 | ❌ | Invoice checkout not designed |
| C3.2 | ❌ | Invoice checkout not designed |
| C3.3 | ❌ | Invoice checkout not designed |
| C3.4 | ❌ | Invoice checkout not designed |
| C4.1 | ✅ |  |
| C4.2 | ⚠️ | Phone fields are filled in; should stay empty |
| C4.3 | ✅ |  |
| C4.4 | ✅ |  |
| C4.5 | ✅ |  |
| C4.6 | ❌ | "Product not found in eligible products" toast not shown |
| C4.7 | ✅ |  |
| D1 | ⚠️ | POS cart confirm, triggered by cart Charge |
| D2 | ✅ |  |
| D3 | ✅ |  |
| D4 | ⚠️ | No "Performing Order Payment." overlay |
| D5 | ✅ | Placeholder (not confirmed) |
| D6 | ❌ | Success toast + Screen 2 not shown (POS receipt instead) |
| D7 | ❌ | Failure state not shown |
| D8 | ✅ | Placeholder (not confirmed) |
| E1 | ❌ | Screen 2 not designed (removed in favour of POS receipt) |
| E2 | ❌ |  |
| E3 | ❌ |  |
| E4 | ❌ |  |
| E5 | ❌ |  |
| E6 | ❌ |  |
| E7 | ❌ |  |
| E8 | ❌ |  |
| E9 | ❌ |  |
| E10 | ❌ |  |
| E11 | ❌ |  |
| E12 | ❌ |  |
| E13 | ❌ |  |
| E14 | ❌ |  |
| E15 | ✅ | Awareness only |
| F1 | ✅ | Brand red used (visual) |
| F2 | ✅ |  |
| F3 | ✅ |  |
| F4 | ✅ |  |
| F5 | ⚠️ | Has an "Exit demo state" link |
| G1 | ❌ |  |
| G2 | ⚠️ | Lookup failure is an inline alert, not a toast |
| G3 | ❌ |  |
| G4 | ❌ |  |
| G5 | ❌ |  |
| G6 | ❌ |  |
| G7 | ❌ |  |
| G8 | ✅ |  |
| H1 | ⚠️ | Via POS cart |
| H2 | ❌ |  |
| H3 | ❌ |  |
| H4 | ⚠️ | Via POS cart |
| H5 | ✅ |  |
| J1 | ⚠️ | Phone step, not the single-page empty state |
| J2 | ⚠️ | Uses balance data + made-up products |
| J2a | ✅ |  |
| J3 | ❌ |  |
| J4 | ❌ |  |
| J5 | ❌ |  |
| J6 | ✅ |  |
| J7 | ⚠️ | Dialog |
| J8 | ⚠️ | Inline alert |
| J9 | ❌ |  |
| J10 | ❌ |  |
| J11 | ✅ |  |
| J12 | ⚠️ | Overlay yes; toast style board no |
| J13 | ❌ |  |
| J14 | ❌ |  |

## ➕ Extras

| # | Extra | Action |
|---|---|---|
| X1 | Confirm-number field + "Numbers don't match" alert | Remove |
| X2 | On-screen keypad | Remove |
| X3 | Step header CARRIER · PHONE · PAY and the 2-step flow | Remove |
| X4 | "Matched account" preview card on the phone step | Remove |
| X5 | Minimum / Maximum / Other amount buttons (I1) | Remove |
| X6 | Product cards with Type / Fee / Total stats | Remove |
| X7 | "Cap $2000" hint | Remove |
| X8 | "Due today" summary + "Ultra Mobile Service Payment" label in main column | Remove |
| X9 | Demo hint "(Demo: a number ending in 0000…)" | Remove |
| X10 | "From partner portal" chip, "Set by partner" label + explanation text | Remove (lock icon kept as visual) |
| X11 | "Exit demo state" link on Access Denied | Remove |
| X12 | Phone number in Payment History title | Remove |
| X13 | "Lookup failed" alert title | Remove |
| X14 | Coloured status dots on Subscriber Status / Renewal / Account Status | Keep? (visual only, text unchanged) |
| X15 | Info icon on Notices; print/search/lock icons | Keep (visual) |

Section I (must-not-have): only I1 was present (X5).
