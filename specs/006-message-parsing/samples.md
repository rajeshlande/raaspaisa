# Sample messages for the parser

These are test inputs written for this feature. They are not copied from a bank.

1. `You spent R79.99 at WAVEFORM PREMIUM using your card ending in 4092. The payment was authorized on 28 Dec 2026 at 20:12.` → expense, 79.99, 2026-12-28, 20:12, merchant `WAVEFORM PREMIUM`, last4 `4092`.
2. `Rs.1,250.00 debited from A/c XX1234 on 05-01-2027 to MARKET LANE. Avl Bal Rs.8,000.00` → expense, 1250, 2027-01-05, merchant `MARKET LANE`, last4 `1234`.
3. `INR 4,500 credited to your account on 03/01/2027 from ACME PAYROLL.` → income, 4500, 2027-01-03, merchant `ACME PAYROLL`.
4. `Hello, how are you?` → no amount, unreadable.
