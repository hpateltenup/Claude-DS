# Ultra Mobile – Design Brief

Design the screens for **Ultra Mobile**, a payment page inside the **SPIFD retail portal** (RTPAY Connect). This brief describes what the page must do, every screen and state, the exact text, and the rules the design must respect. The behavior described here is how the app works today and must stay the same. The visual design can be refreshed.

---

## 1. Product context

| | |
|---|---|
| **Who uses it** | A store clerk at a phone/convenience store counter, with the customer standing in front of them |
| **What they do** | Take a payment for an Ultra Mobile prepaid customer: a monthly plan payment, a top-up, or a wallet load |
| **Device** | Desktop/laptop browser at the counter (primary). Must also work on tablet and narrow screens |
| **Speed matters** | The customer is waiting. The clerk should be able to go from phone number to payment in under a minute |
| **Languages** | English and Spanish (the clerk's preference). Spanish text is often ~30% longer, so leave room |
| **Already on screen** | The portal header sits above this page: SPIFD logo, icon buttons, a dark navy menu bar (All Brands, Activations, Topups, Pins, Bill Pay, Gift Cards, brand search). **Do not redesign the header**; design only the content area below it |

**One-sentence flow:** look up a phone number → see the subscriber → pick a product and amount → read the no-refund policy aloud and tick agreement → choose how the customer pays → confirm → print a receipt.

Ultra Mobile does **only** this payment flow. There are no activation, SIM, device, plan-change or add-on screens to design.

---

## 2. Screens to design

| # | Screen | When it shows |
|---|---|---|
| 1 | **Subscriber Lookup** (main screen) | Opening Ultra Mobile. Holds lookup, subscriber details, product, policy, payment and history, all on one page |
| 2 | **Purchase Confirmation** | After a successful payment |
| 3 | **Payment confirmation popup** | Over screen 1 when the clerk clicks Make Payment |
| 4 | **Access Denied** | The clerk has no permission for Ultra Mobile |

Screen 1 has many **states**. Design each one (see section 4).

---

## 3. Layout (current baseline)

Screens 1 and 2 use **two columns**:

```text
┌──────────── MAIN COLUMN (~70%) ────────────┐ ┌── SIDE COLUMN (~30%) ──┐
│ Header card: Ultra logo + page title        │ │ PURCHASE DETAILS card  │
│ Lookup card                                 │ │ (cart summary + all    │
│ Subscriber Details panel                    │ │  payment controls)     │
│ Product Selection panel                     │ │                        │
│ Cancellation Policy card                    │ │ Small SPIFD banner     │
│ Payment History table (optional)            │ │                        │
│                  [Show History] [Cancel]    │ │                        │
└─────────────────────────────────────────────┘ └────────────────────────┘
```

- **Desktop:** side by side. **Tablet:** about 2/3 and 1/3. **Narrow:** stacked. Today Purchase Details drops to the very bottom, below Cancel Order; a better narrow-screen placement is welcome.
- All payment controls live in the **Purchase Details** card. The clerk always sees the running total next to the details.
- Subscriber Details and Product Selection are **collapsible panels**, open by default.

---

## 4. Screen 1 – Subscriber Lookup: content and states

### 4.1 Header card
- Ultra Mobile logo (left) and the title **"Subscriber Lookup"**.

### 4.2 Lookup card

| Element | Text | Behavior |
|---|---|---|
| Phone field | Label: **Enter Wireless Number** | Auto-formats as `(949) 875-8155` while typing. Max 10 digits |
| Primary button | **Submit** (search icon) | Disabled until 10 digits are entered. Enter key also submits |
| Secondary button | **Clear** | Empties the field and resets the whole page |

Field errors: **"Wireless Number is required"** · **"Wireless Number must be valid"**

### 4.3 State A – Empty (page just opened)
- Only the header card, the lookup card, and **Cancel Order** are visible in the main column.
- Purchase Details shows the empty state **"No Items in Cart"**.

### 4.4 State B – Loading
- A full-page loading overlay with a heading and a message. Messages used:
  - "Getting Brand info...Please wait" (page opening)
  - "Looking up customer...Please wait" (after Submit)
  - "Performing Order Payment." (after confirming payment)
  - "Receipt Retrieval." (printing)

### 4.5 State C – Subscriber found

Three sections appear below the lookup card, plus a **Show Payment History** button.

**a) Subscriber Details** (read-only panel)

| Label | Example value | Rule |
|---|---|---|
| Phone Number | (949) 875-8155 | Always shown |
| Account Balance | $12.50 | Hide if no value |
| Account Status | Active / Inactive | Hide if no value. Should read clearly as a status |
| Subscriber Plan Name | 12GB \| 1 Month - Regular Plan | Hide if no value. Long names truncate |
| Subscriber Status | e.g. Active | Hide if no value |
| Next Month Renewal Status | e.g. Paid / Unpaid | Hide if no value |
| Notices | Bulleted list of messages from the carrier | If none: **"No Notices"**. Show the first 3; with 3 or more, show a **Show More / Show Less** toggle. The last visible line truncates when collapsed |

Fields vary by customer, so the layout must look right with 1 field or all 7.

**b) Product Selection** (panel)

| Element | Text | Behavior |
|---|---|---|
| Dropdown | **Select Product** | Lists the products this customer can buy (from the carrier) |
| Amount field | **Enter Amount**, `$` prefix | Appears after a product is picked |
| Helper text | **Min amount $X** (left) · **Max amount $Y** (right) | Only for range products |

Two product types:

| Type | Amount field |
|---|---|
| **Fixed price** (e.g. a monthly plan) | Pre-filled with the price, **read-only** |
| **Range** (e.g. wallet load $3–$100) | Editable, starts at the minimum. Numbers and up to 2 decimals only |

Amount error: **"Value must be between {min} and {max}."**. Invalid amounts are cleared when the field loses focus.

**c) Cancellation Policy** (card)
- Header strip: **"MUST READ OUT LOUD TO THE CUSTOMER"** (this is a compliance requirement and must stand out).
- Message: **"All sales are final. No cancellation or refunds will be accepted after processing payment."**
- Checkbox: **"Customer agrees and Accept the cancellation policy"**.
- Nothing can be paid until this is ticked.

**d) Bottom actions** (right-aligned, main column)
- **Show Payment History** / **Hide Payment History** (toggle, only after a lookup).
- **Cancel Order** (red, always visible). It leaves Ultra Mobile and returns to the portal home.

### 4.6 State D – Lookup failed
- A red toast/snackbar with the backend's message. No subscriber sections appear.

### 4.7 State E – Payment History open
- A card titled **"Payment History"** with a table:

| Date & Time EST | Brand | Product | Total Amount | RTPay Conf. ID | Action |
|---|---|---|---|---|---|
| 10/07/2026 2:15 PM | Ultra Mobile | 12GB \| 1 Month | $26.00 | 123456789 | 🖨 print icon |

- Pagination with **"Items per page"**. Empty: **"No data available"**.
- The print icon reprints that receipt in English.

---

## 5. Purchase Details card (side column) – all states

This is the most important card for the design. It reveals content step by step.

**P1 – No product**
```text
PURCHASE DETAILS
   No Items in Cart
```

**P2 – Product picked, policy not ticked**
```text
PURCHASE DETAILS
Selected Product        12GB | 1 Month
Payment                         $25.00
Fee                              $1.00
──────────────────────────────────────
TOTAL PAYMENT                   $26.00

[ $  MAKE PAYMENT ]   ← visible but disabled
```

**P3 – Policy ticked, payment options shown** (standard checkout)
```text
PURCHASE DETAILS
…summary… TOTAL PAYMENT         $26.00
──────────────────────────────────────
Payment Method        [ Cash        ▾ ]
Terminal              [ Front Counter ▾ ]   ← card payments only
Amount Received [$ 30.00 ]   Change due
                                 $4.00     ← cash only
──────────────────────────────────────
[ $  MAKE PAYMENT ]   ← enabled (green)
```

| Payment Method | Amount Received | Change due | Terminal |
|---|---|---|---|
| **Cash** | Clerk types it | Shown, large | Hidden |
| **Debit Card** | Auto = total, read-only | Hidden | Shown, required |
| **Credit** | Auto = total, read-only | Hidden | Shown, required |

Amount Received errors: **"Amount Received is required"** · **"Amount must be at least $26.00"** · **"Amount Received cannot exceed $2000"**

**Make Payment** is enabled only when the policy is ticked, the total is above $0, Amount Received ≥ total, and a terminal is chosen for card payments.

**P4 – Invoice checkout variant** (alternative checkout, switched on per store)
```text
PURCHASE DETAILS
…summary… TOTAL PAYMENT         $26.00

[   SUBMIT ORDER   ]   ← no payment method, no amount received
```
Clicking it creates an invoice and sends the clerk to a separate Invoice app, where payment is taken. Enabled when the policy is ticked and the total is above $0.

**P5 – Locked product (partner-portal entry)**
When the clerk arrives from a partner portal, the subscriber is looked up automatically. The product and amount are pre-filled and **cannot be changed** (both fields disabled). A warning toast may say the amount was raised to the minimum or lowered to the maximum. Show that these fields are intentionally locked, not broken.

---

## 6. Feature variants (design all of them)

| Variant | Switch | What changes |
|---|---|---|
| **Standard checkout** | Invoice checkout OFF | P3: payment method + amount received + Make Payment → Confirmation screen |
| **Invoice checkout** | Invoice checkout ON | P4: only Submit Order → leaves to Invoice app |
| **Cash only** | Card terminals OFF, or store has no terminals | Payment Method list = **Cash** only |
| **Cash + cards** | Card terminals ON and store has terminals | Payment Method list = **Cash, Debit Card, Credit**; card shows Terminal dropdown |
| **Partner entry** | Arrived from partner portal | Product + amount locked (P5) |

---

## 7. Screen 3 – Payment confirmation popup

- A modal over the page when **Make Payment** is clicked.
- Purpose: a last "are you sure" before money is taken. Depending on store security settings it may ask for an extra confirmation step (for example a PIN).
- Buttons: **Cancel** (closes, nothing happens) and **Confirm** (sends the payment).
- After confirming: loading overlay **"Performing Order Payment."**, then either:
  - **Success:** green toast **"SUCCESS!! You have successfully made a payment."** and go to Screen 2.
  - **Failure:** red toast with the reason; the clerk stays on Screen 1 and can retry.

---

## 8. Screen 2 – Purchase Confirmation

Title: **"Purchase Confirmation"**

**Main column**
- Subscriber Details panel (same as Screen 1).
- **Purchase Confirmation** panel:

| Label | Example |
|---|---|
| Carrier Confirmation | UM-8F2K4L9Q (long text, full width) |
| Rt2 Confirmation | 987654321 |
| Payment Amount | $26.00 |

- Actions:
  - **New Payment** (left): back to an empty Subscriber Lookup.
  - **Print Receipt in Spanish** and **Print Receipt in English** (right, print icon). Each opens the browser print dialog with the receipt.

**Side column – Purchase Details (read-only)**

| Line | Example |
|---|---|
| Selected Product | 12GB \| 1 Month - Regular Plan |
| Plan Cost | $25.00 |
| Fee (hide if $0) | $1.00 |
| **Total Payment** | **$26.00** |
| Amount Received | $30.00 |
| **Change due** | **$4.00** |

Change due should be easy to read; the clerk hands this back to the customer.

---

## 9. Screen 4 – Access Denied

- Large warning icon (dark red).
- **"ACCESS DENIED"**
- **"You do not have permissions to access this application."**
- **"Please contact customer care at 1-866-236-7733 to request permission to the application"**
- No actions.

---

## 10. Messages (toasts)

| Type | Example |
|---|---|
| Success | SUCCESS!! You have successfully made a payment. |
| Error | Product not found in eligible products · Receipt Retrieval failed. Error: … · Failed to fetch brand information · backend messages |
| Warning | Amount adjusted to the product's maximum / minimum (partner entry) |

---

## 11. Sample data for mockups

These are the team's **test** subscribers. The phone numbers and plan names are from the test data. The prices, balances and statuses are illustrative.

| Phone | Plan | Use it to show |
|---|---|---|
| (949) 875-8155 | 500MB \| 1 Month | Small plan, fixed price |
| (949) 875-7173 | 25GB \| 1 Month - Promo Plan | Promo plan |
| (657) 342-9615 | 12GB \| 1 Month - Regular Plan | Standard case (use as the main mockup) |
| (520) 476-7173 | 24GB \| 1 Month - Regular Plan | Regular plan, different price |
| (949) 875-7683 | MultiLine \| Primary - Ultra Unlimited \| 1 Month | Long plan name, several notices |
| (949) 875-8066 | MultiLine \| Secondary - Ultra Unlimited \| 1 Month - Second Line | Long name; possibly no products to buy (show the empty dropdown case) |

Example notices (illustrative):
- "This line is part of a multi-line account."
- "Plan renews on 11/01/2026."
- "Auto-pay is not enabled."
- "Customer has a pending port request."

Example products (illustrative):
- **Ultra 12GB – 1 Month** · fixed $25.00 · fee $1.00
- **Ultra Wallet Load** · range $3.00–$100.00 · fee fetched per amount
- **Ultra Unlimited – 1 Month** · fixed $49.00 · fee $1.00

---

## 12. Current visual baseline

Use these as the starting point. A refresh within the same brand family is fine.

| Token | Value | Used for |
|---|---|---|
| Navy | `#17245B` | Headings, panel titles, receipt buttons, card top borders |
| Portal blue | `#3555F8` / `#3366FF` | Primary buttons, links, menu bar accent |
| Payment green | `#33CC00` | Make Payment button, Purchase Details accent |
| Danger red | `#990000` | Access Denied, errors; Cancel Order is red |
| Neutral grey | `#CCCCCC` / `#777777` | Dividers, secondary text, policy header strip |
| Page background | Light grey | Behind white cards |

- Component style: Material (Vuetify 3) cards, expansion panels, outlined text fields, dropdowns, tonal buttons. Font Awesome icons.
- Cards have a coloured top border: navy/blue for the header card, green for Purchase Details.
- Currency always shows 2 decimals: `$26.00`. Phone numbers always show as `(XXX) XXX-XXXX`.

---

## 13. Must-keep rules (do not change)

1. Payment options appear **only after** a product is chosen and the policy is ticked.
2. The policy text must be prominent and labelled **must read out loud**.
3. The total is always visible next to the payment controls.
4. Make Payment always needs a confirmation popup before money is taken.
5. Locked fields in partner entry stay locked.
6. Cancel Order stays available at all times.
7. Both receipt languages (English and Spanish) stay on the confirmation screen.
8. Subscriber fields with no value are hidden, not shown as blank or "N/A".

---

## 14. Deliverables requested

1. Screen 1 in states: Empty, Subscriber found (P2), Ready to pay with Cash (P3), Ready to pay with Card + Terminal, Invoice checkout (P4), Partner entry with locked product (P5), Payment History open, Lookup error.
2. Payment confirmation popup.
3. Screen 2 – Purchase Confirmation.
4. Screen 4 – Access Denied.
5. Loading overlay and toast styles.
6. Desktop (1440px) for all; tablet (~900px) and narrow (~400px) for Screen 1 State P3 and Screen 2.
7. One Spanish version of Screen 1 (P3) to check text length.

Spanish reference for key labels: Subscriber Lookup → **Búsqueda de suscriptores** · Product Selection → **Selección de Producto** · Enter Wireless Number → **Ingrese Número Inalámbrico** · Must read out loud → **Debe leerse en voz alta al cliente** · Payment History → **Historial de Pagos** · Purchase Details → **Detalles de la Compra** · Cancel Order → **Cancelar Pedido**.
