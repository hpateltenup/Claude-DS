
# Ultra Mobile – Design Brief

Design the screens for **Ultra Mobile**, a payment page inside the **SPIFD retail portal** (RTPAY Connect). This brief describes what the page must do, every screen and state, the exact text, and the rules the design must respect. The behavior described here is how the app works today and must stay the same. The visual design can be refreshed.

---

## 1. Product context

| | |
|---|---|
| **Who uses it** | A store clerk at a phone/convenience store counter, with the customer standing in front of them |
| **What they do** | Take a payment for an Ultra Mobile prepaid customer: a monthly plan payment, a top-up, or a wallet load |
| **Device** | Desktop/laptop browser at the counter (primary). Must also work on tablet and narrow screens |
| **Speed matters** | The customer is waiting, so the screen should be quick to scan. (Design goal, not a feature of the app) |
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
  - "Logging in into our system..." (page opening, loading the clerk's details)
  - "Getting Brand info...Please wait" (page opening)
  - "Looking up customer...Please wait" (after Submit)
  - "Performing Order Payment." (after confirming payment)
  - "Receipt Retrieval." (printing)

### 4.5 State C – Subscriber found

Three sections appear below the lookup card, plus a **Show Payment History** button.

Looking up a second number **without** clicking Clear replaces the subscriber details, but the previously selected product, amount and policy tick stay as they were. Only **Clear** resets them.

**a) Subscriber Details** (read-only panel)

| Label | Example value | Rule |
|---|---|---|
| Phone Number | (949) 875-8155 | Always shown |
| Account Balance | $12.50 | Hide if no value. Also hidden when the balance is exactly $0 (never shows "$0.00") |
| Account Status | Active / Inactive | Hide if no value. Should read clearly as a status |
| Subscriber Plan Name | 12GB \| 1 Month - Regular Plan | Hide if no value. Long names truncate |
| Subscriber Status | e.g. Active | Hide if no value |
| Next Month Renewal Status | e.g. Paid / Unpaid | Hide if no value |
| Notices | Bulleted list of messages from the carrier | If none: **"No Notices"**. Show the first 3; with 3 or more, show a **Show More / Show Less** toggle. The last visible line truncates when collapsed |

Fields vary by customer. Phone Number and Notices always show; the other 5 come and go. The layout must look right with only those 2 or with all 7.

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

Amount error: **"Value must be between {min} and {max}."** (numbers shown without `$`, e.g. "between 3 and 100"). Invalid amounts are cleared when the field loses focus.

If the customer has no products, the dropdown opens with the built-in text "No data available". There is no special message.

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
- If a previous customer was already on screen, their details **stay** on screen after a failed lookup. The page is only emptied by **Clear**.

### 4.7 State E – Payment History open
- A card titled **"Payment History"** with a table:

| Date & Time EST | Brand | Product | Total Amount | RTPay Conf. ID | Action |
|---|---|---|---|---|---|
| 10/07/2026 2:15 PM | Ultra Mobile | 12GB \| 1 Month | $26.00 | 123456789 | 🖨 print icon |

- Pagination with **"Items per page"**. Empty: **"No data available"**.
- Today the table title and these two texts stay in English even when the page is in Spanish (the column headers do translate).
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
On this screen the Fee row always shows, even when it is $0.00.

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
| *(none chosen yet)* | Shows $0, read-only | Hidden | Hidden |

The Terminal dropdown comes from a shared component. Its label and options ("Front Counter") are placeholders, not confirmed text.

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
When the clerk arrives from a partner portal, the subscriber is looked up automatically. The product and amount are pre-filled and **cannot be changed** (both fields disabled). A warning toast may say the amount was raised to the minimum or lowered to the maximum (exact wording not confirmed). Show that these fields are intentionally locked, not broken. The **Enter Wireless Number** field stays **empty** in this case; the number appears only in Subscriber Details.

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
- Purpose: a last "are you sure" before money is taken. Depending on store security settings it may ask for an extra confirmation step.
- Buttons: a cancel action (closes, nothing happens) and a confirm action (sends the payment).
- **Not confirmed:** this popup is a shared component whose code is not in the Ultra Mobile repo. Its title, text, button labels and any PIN/approval step must be checked in the running app before the design is final.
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
| Carrier Confirmation | UM-8F2K4L9Q (illustrative format; long text, full width) |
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
| Warning | Amount adjusted to the product's maximum / minimum (partner entry; exact wording not confirmed) |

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
| (949) 875-8066 | MultiLine \| Secondary - Ultra Unlimited \| 1 Month - Second Line | Long name. (Whether a secondary line gets products is unknown; check with the test number) |

**Real lookup results** (test numbers (949) 875-8155 and (657) 342-9615). **Use these for the main mockups.**

| Field | Value returned | Shown on screen |
|---|---|---|
| Phone Number | (949) 875-8155 | Yes |
| Account Balance | empty | **No (hidden)** |
| Account Status | empty | **No (hidden)** |
| Subscriber Plan Name | Ultra 1 Month 500MB / Ultra 1 Month 12GB | Yes |
| Subscriber Status | Active | Yes |
| Next Month Renewal Status | Paid | Yes |
| Notices | "If the customer chooses to apply the wallet balance to their renewal payment, the payment would need to be processed via the Ultra Retailer Portal" | Yes |

Product returned for both numbers (only one):
- **Ultra Wallet $2.50-$100** · range product, min $2.50, max $100.00 · fixed fee $1.00 · amount starts at $2.50, so the total starts at $3.50

So the default Subscriber Details card shows **5 items** and no balance.

**Account Balance and Account Status must stay in the design.** The app already displays them whenever the backend sends a value. Today the backend sends them empty, but that may change for other numbers or in future. Design the Subscriber Details card in **two versions**:

| Version | When | Card shows |
|---|---|---|
| **A – Without balance** (default, today's real data) | `customerBalance` and `customerActive` empty | Phone Number, Subscriber Plan Name, Subscriber Status, Next Month Renewal Status, Notices |
| **B – With balance** (future / other numbers) | `customerBalance` and `customerActive` have values | All of A, plus **Account Balance** (e.g. $12.50) and **Account Status** (Active / Inactive) |

Rules for both versions:
- One layout that works for both. When the balance is missing, nothing is left behind: no empty slot, no "$0.00", no "N/A", no placeholder.
- Account Balance may be visually prominent in version B, but version A must still look complete and intentional.
- Balance and status can appear independently (balance without status, or status without balance).

Illustrative only (not seen in real data yet): a fixed-price plan product, more than 3 notices, a returned balance.

### 11.1 Lookup response → what to display

This maps **every field** in the subscriber lookup response to the screen. Use these labels exactly. A field marked "Not displayed" must not appear anywhere in the design.

A value counts as **empty** when it is missing, `null`, or `""`. Empty fields are hidden (except Notices, which shows "No Notices").

**`customer` → Subscriber Details panel** (panel title: **Subscriber Details** / *Datos del suscriptor*)

| API field | Displayed? | Label (EN) | Label (ES) | How the value is shown |
|---|---|---|---|---|
| `customer.phoneNumber` | Always | **Phone Number** | Número de Teléfono | Formatted `(949) 875-8155` |
| `customer.customerBalance` | Only if not empty and not 0 | **Account Balance** | Saldo de la Cuenta | Currency `$12.50` |
| `customer.customerActive` | Only if not empty | **Account Status** | Estado de la Cuenta | `"true"` → **Active** / *Activo*; anything else → **Inactive** / *Inactivo* |
| `customer.currentPlanName` | Only if not empty | **Subscriber Plan Name** | Nombre del plan suscripción | Text as sent, e.g. "Ultra 1 Month 500MB". Truncates if long |
| `customer.userState` | Only if not empty | **Subscriber Status** | Estado de su suscripción | Text as sent, e.g. "Active" (not translated) |
| `customer.subscriptionPlanPaidStatus` | Only if not empty | **Next Month Renewal Status** | Estado de la renovación del próximo mes | Text as sent, e.g. "Paid" (not translated) |
| `customer.customerName` | **Not displayed** | – | – | – |

**`notices` → Subscriber Details panel**

| API field | Displayed? | Label (EN) | Label (ES) | How the value is shown |
|---|---|---|---|---|
| `notices[]` | Always | **Notices** | Avisos | Bulleted list, text as sent (not translated). Empty → **No Notices** / *Sin Avisos*. 3 or more → **Show More** / **Show Less** (*Mostrar más* / *Mostrar menos*) |
| `message` | **Not displayed** | – | – | – |

**`plan` → Not displayed anywhere**

| API field | Displayed? |
|---|---|
| `plan.planName` | **Not displayed** |
| `plan.planCost` | **Not displayed** |
| `plan.planState` | **Not displayed** |

**`eligibleProducts[]` → Product Selection panel and Purchase Details card** (panel title: **Product Selection** / *Selección de Producto*; card title: **Purchase Details** / *Detalles de la Compra*)

| API field | Displayed? | Where / label (EN) | Label (ES) | How it's used |
|---|---|---|---|---|
| `name` | Yes | **Select Product** dropdown options; **Selected Product** row in Purchase Details | Seleccionar Producto; Producto seleccionado | Text as sent, e.g. "Ultra Wallet $2.50-$100" |
| `minValue` | Yes, range products only | **Min amount** under the amount field | Monto mínimo | `$2.50`. Also the starting amount and the lower limit |
| `maxValue` | Yes, range products only | **Max amount** under the amount field | Monto máximo | `$100.00`. Upper limit. For fixed products it is the price shown in the locked amount field |
| `isFixedAmount` | No (controls UI) | – | – | `false` → amount editable + Min/Max shown. `true` → amount locked to `maxValue`, no Min/Max |
| `fee` | Yes | **Fee** row in Purchase Details | Cargo | `$1.00`. Used when `isFeeVariable` is `false` |
| `isFeeVariable` | No (controls UI) | – | – | `true` → Fee is recalculated by the backend whenever the amount changes, instead of using `fee` |
| `productCode` | **Not displayed** | – | – | Sent with the payment |
| `productID` | **Not displayed** | – | – | Used internally |
| `carrierProductCode`, `countryID`, `productCategory`, `hasDisclaimer`, `activationFlag`, `isCancelleable`, `overPaymentFlag`, `partialPaymentFlag`, `zipcodeRequired`, `amount` | **Not displayed and not used** | – | – | Ignored by the app. Do not design anything for them |

**Calculated values in Purchase Details** (not API fields)

| Label (EN) | Label (ES) | Value |
|---|---|---|
| **Payment** | Pago | The amount in the Enter Amount field |
| **Fee** | Cargo | From `fee` (or recalculated for variable-fee products) |
| **Total Payment** | Pago Total | Payment + Fee |

### 11.2 What the clerk sees for the real test numbers

For (949) 875-8155:

```text
SUBSCRIBER DETAILS
Phone Number                 (949) 875-8155
Subscriber Plan Name         Ultra 1 Month 500MB
Subscriber Status            Active
Next Month Renewal Status    Paid
Notices
 • If the customer chooses to apply the wallet balance to their renewal
   payment, the payment would need to be processed via the Ultra Retailer Portal

PRODUCT SELECTION
Select Product   [ Ultra Wallet $2.50-$100 ▾ ]
Enter Amount     [ $ 2.50 ]
Min amount $2.50                     Max amount $100.00

PURCHASE DETAILS
Selected Product        Ultra Wallet $2.50-$100
Payment                                   $2.50
Fee                                       $1.00
Total Payment                             $3.50
```

(657) 342-9615 looks the same except Subscriber Plan Name is "Ultra 1 Month 12GB".

**Not shown** for these numbers: Account Balance and Account Status (both empty), customer name, plan details.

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

- Logo: use `UltraMobile-Logos/ultra-mobile-logo-current-400x180.png` (purple "ultra" wordmark with globe, "MOBILE" below; transparent background). This is the logo the app shows today. Older variants are in `UltraMobile-Logos/other-variants/` for reference only.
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
6. Cancel Order stays available at all times on the Subscriber Lookup screen. (The confirmation screen has no Cancel Order; it has New Payment.)
7. Both receipt languages (English and Spanish) stay on the confirmation screen.
8. Subscriber fields with no value are hidden, not shown as blank or "N/A". Exception: Notices shows "No Notices".

---

## 14. Deliverables requested

1. Screen 1 in states: Empty, Subscriber found (P2), Ready to pay with Cash (P3), Ready to pay with Card + Terminal, Invoice checkout (P4), Partner entry with locked product (P5), Payment History open, Lookup error.
2. Subscriber Details card in both versions: without balance (real data) and with Account Balance + Account Status (future data). See §11.
3. Payment confirmation popup.
4. Screen 2 – Purchase Confirmation.
5. Screen 4 – Access Denied.
6. Loading overlay and toast styles.
7. Desktop (1440px) for all; tablet (~900px) and narrow (~400px) for Screen 1 State P3 and Screen 2.
8. One Spanish version of Screen 1 (P3) to check text length.

Spanish reference for key labels: Subscriber Lookup → **Búsqueda de suscriptores** · Product Selection → **Selección de Producto** · Enter Wireless Number → **Ingrese Número Inalámbrico** · Must read out loud → **Debe leerse en voz alta al cliente** · Payment History → **Historial de Pagos** · Purchase Details → **Detalles de la Compra** · Cancel Order → **Cancelar Pedido**.
