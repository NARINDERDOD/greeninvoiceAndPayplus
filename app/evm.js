const evm = {
    run: async function (contactData, mobile, email, customerName, totalAmount,numberOfPayments) {
        console.log("Running evm function with data:", contactData, mobile, email, customerName, totalAmount,numberOfPayments);

        if (isNaN(totalAmount) || totalAmount <= 0) {
            console.error("Invalid totalAmount:", totalAmount);
            alert("Please enter a valid amount greater than 0!");


            return;
        }

        // HIDE the widget-container when starting
        const widget = document.querySelector(".widget-container");
        if (widget) widget.style.display = "none";

        // SHOW loader in invoiceOutput
        const outputEl = document.getElementById("invoiceOutput");
        outputEl.style.display = "block";
        outputEl.innerHTML = `
            <div class="zoho-dots-loader">
                <span class="dot red"></span>
                <span class="dot green"></span>
                <span class="dot blue"></span>
                <span class="dot orange"></span>
                <span style="margin-left: 8px;">Waiting for payment result...</span>
            </div>
        `;

        try {




 console.log("[DEBUG] About to call findAndOrCustomer");
            const customerid = await findAndOrCustomer(customerName, mobile, email);
            console.log("[DEBUG] findAndOrCustomer returned:", customerid);

            const customerData = {
                customer_name: customerName,
                email: email,
                phone: mobile,
                uid: customerid || "",
            };
            console.log("[DEBUG] customerData:", customerData);
       

    
            const payload = {
  device_uid: "e5890006-d3c6-4195-a1a8-ef1b5e6e236f",
  amount: parseFloat(totalAmount.toFixed()),
  currency_code: "ILS",
  charge_method: 1,
  credit_terms: 8,
  customer_uid: customerid
 
};

// Only add 'payments' if numberOfPayments > 1
if (numberOfPayments > 1) {
  payload.payments = {
    number: numberOfPayments
  };
}


            console.log("[DEBUG] Sending params:", payload);

            // const request = {
            //     url: "https://restapi.payplus.co.il/api/v1.0/Device/TransactionByDevice",
            //     body: payload,
            //     headers: {
            //         "Content-Type": "application/json",
            //         Authorization: '{"api_key":"70f59af4-73fe-4e1c-bdac-b759eb67149c","secret_key":"239409f8-99bd-40db-af22-73abf9bf0127"}'
            //     }
            // };

            ZOHO.CRM.HTTP.post(request)
                .then(function (apiResponse) {
                    console.log("apiResponse:  ", apiResponse);

                    // Check if apiResponse is a string, and parse it if so
                    const response = typeof apiResponse === "string" ? JSON.parse(apiResponse) : apiResponse;

                    console.log("✅ API Response:", response);

                    // Check if the response contains 'results'
                    if (response && response.results) {
                        // Handle based on the 'status' in the results
                        if (response.results.status === "success") {


                            // Extracting all details into variables
                            // Extracting all details into variables
                            const status = response.results.status;
                            const code = response.results.code;
                            const description = response.results.description;

                            // Extracting other properties from the 'data' object
                            const casherName = response.data.data.casher_name || null;
                            const cashierUid = response.data.data.cashier_uid || null;
                            const customerUid = response.data.data.customer_uid || null;

                            const terminalUid = response.data.terminal_uid || null;

                            const transaction = response.data.transaction || {};
                            const transactionUid = transaction.uid || null;
                            const transactionNumber = transaction.number || null;
                            const amount = transaction.amount || null;

                            const transactionType = transaction.type || null;
                            const transactionTypeCode = transaction.transaction_type || null;
                            const transactionDate = transaction.date || null;

                            const cardInformation = response.data.data.card_information;


                            console.log("cardInformation:", cardInformation);

                            // If card_information is not null or undefined, safely access its properties
                            const cardToken = cardInformation && cardInformation.token ? cardInformation.token : null;
                            const cardTokenNumber = cardInformation && cardInformation.token_number ? cardInformation.token_number : null;
                            const cardFourDigits = cardInformation && cardInformation.four_digits ? cardInformation.four_digits : null;
                            const cardExpiryMonth = cardInformation && cardInformation.expiry_month ? cardInformation.expiry_month : null;
                            const cardExpiryYear = cardInformation && cardInformation.expiry_year ? cardInformation.expiry_year : null;
                            const pinLimitExceeded = cardInformation && cardInformation.pin_limit_exceeded ? cardInformation.pin_limit_exceeded : false;
                            const clearingId = cardInformation && cardInformation.clearing_id ? cardInformation.clearing_id : null;
                            const brandId = cardInformation && cardInformation.brand_id ? cardInformation.brand_id : null;
                            const issuerId = cardInformation && cardInformation.issuer_id ? cardInformation.issuer_id : null;
                            const cardForeign = cardInformation && cardInformation.card_foreign ? cardInformation.card_foreign : null;
                            const issuerName = cardInformation && cardInformation.issuer_name ? cardInformation.issuer_name : null;
                            const clearingName = cardInformation && cardInformation.clearing_name ? cardInformation.clearing_name : null;
                            const brandName = cardInformation && cardInformation.brand_name ? cardInformation.brand_name : null;

                            // Logging all extracted details to the console
                            console.log("Status:", status);
                            console.log("Code:", code);
                            console.log("Description:", description);

                            console.log("Casher Name:", casherName);  // Should be properly logged now
                            console.log("Cashier UID:", cashierUid);
                            console.log("Customer UID:", customerUid);

                            console.log("Terminal UID:", terminalUid);

                            console.log("Transaction UID:", transactionUid);
                            console.log("Transaction Number:", transactionNumber);
                            console.log("Transaction Type:", transactionType);
                            console.log("Transaction Type Code:", transactionTypeCode);
                            console.log("Transaction Date:", transactionDate);
                            console.log("amount:", amount);


                            console.log("Card Token:", cardToken);
                            console.log("Card Token Number:", cardTokenNumber);
                            console.log("Card Four Digits:", cardFourDigits);
                            console.log("Card Expiry Month:", cardExpiryMonth);
                            console.log("Card Expiry Year:", cardExpiryYear);
                            console.log("Pin Limit Exceeded:", pinLimitExceeded);
                            console.log("Clearing ID:", clearingId);
                            console.log("Brand ID:", brandId);
                            console.log("Issuer ID:", issuerId);
                            console.log("Card Foreign:", cardForeign);
                            console.log("Issuer Name:", issuerName);
                            console.log("Clearing Name:", clearingName);
                            console.log("Brand Name:", brandName);

                            // Update the UI based on the success response
                            outputEl.innerHTML = `
                            <div style="text-align: center;">
                                <img src="cardReader.png" alt="Success" style="width: 100px; height: 110px; margin-bottom: 10px;">
                                <div>✅ Payment successful!</div>
                                <div>Transaction UID: <strong>${transactionUid}</strong></div>
                                <div>Transaction Number : <strong>${transactionNumber}</strong></div>
                            </div>
                        `;


                            // Determine the card type based on the brand name
                            let cardType = '';

                            if (brandName === 'visa') {
                                cardType = 'Visa (ויזה)';
                            } else if (brandName === 'mastercard') {
                                cardType = 'Mastercard (מאסטרקארד)';
                            } else if (brandName === 'isracard') {
                                cardType = 'Isracard (ישראכרט)';
                            } else {
                                cardType = 'Unknown (לא ידוע)';  // For any unrecognized brand
                            }

                            // // Populate fields in the create page
                            // ZOHO.CRM.UI.Record.populate({
                            //     Payment_Process_ID: transactionNumber,
                            //     createinvoice1__Response: description,
                            //     createinvoice1__Receipt_Type: ["כרטיס אשראי (Credit card)"],
                            //     createinvoice1__Amount_of_Credit_Card: totalAmount.toFixed(2),
                            //     createinvoice1__Credit_Card_Number: cardFourDigits,
                            //     createinvoice1__Credit_Card_Type: cardType,
                            //     createinvoice1__Created_By_Button0:"Emv Machine",
                            //      Installments: String(transactionTypeCode).trim()



                            // }).then(function (data) {
                            //     console.log("✅ setData response:", data);
                            // });
                            const paymentType = ["כרטיס אשראי (Credit card)"];


                            scriptForReceipt.run(
                                amount,
                                cardType,
                                cardFourDigits,
                                paymentType[0],    // <-- unwrap the string
                                transactionTypeCode
                            );

                            //    closeWigdet();

                        } else if (response.results.status === "error") {
                            const desc = response.results.description || "Payment failed";
                            outputEl.innerHTML = "❌ " + desc;
                            //  closeWigdet();

                            document.getElementById("payWithPayPlusBtn").style.display = "inline-block";


                        } else {
                            outputEl.innerHTML = "⚠️ Unexpected status: " + response.results.status;
                        }
                    } else {
                        outputEl.innerHTML = "❌ Unexpected API response structure";
                    }
                })
                .catch(function (err) {
                    console.error("❌ Request failed:", err);
                    outputEl.innerHTML = "❌ An error occurred. Please try again.";

                    // HIDE loader
                    outputEl.style.display = "none";

                    // SHOW widget-container again
                    if (widget) widget.style.display = "";
                });

        } catch (err) {
            console.error("[ERROR] Request failed:", err);
            outputEl.innerHTML = "❌ An error occurred. Please try again.";
            outputEl.style.display = "none";
            if (widget) widget.style.display = "";
        }

        // Function to close the widget
        // function closeWigdet() {
        //     document.getElementById("closeBtn").style.display = "block";
        //     document.getElementById('closeBtn').addEventListener('click', function () {
        //         ZOHO.CRM.UI.Popup.close().then(function (data) {
        //             console.log(data);
        //         });
        //     });
        // }


          async function findAndOrCustomer(customerName, mobile, email) {
            const url = new URL("https://restapi.payplus.co.il/api/v1.0/Customers/View");
            const params = { email, take: "1" };
            Object.keys(params).forEach(key => url.searchParams.append(key, params[key]));

            const request = {
                url: url.toString(),
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                    "Authorization": '{"api_key":"70f59af4-73fe-4e1c-bdac-b759eb67149c","secret_key":"239409f8-99bd-40db-af22-73abf9bf0127"}',
                },
            };

            try {
                const apiResponse = await ZOHO.CRM.HTTP.get(request);
                const parsedResponse = typeof apiResponse === "string" ? JSON.parse(apiResponse) : apiResponse;

                if (parsedResponse && parsedResponse.customers && parsedResponse.customers.length > 0) {
                    const existingCustomer = parsedResponse.customers[0];
                    return existingCustomer.customer_uid;
                } else {
                    return await addCustomer(customerName, mobile, email);
                }
            } catch (err) {
                console.error("[ERROR] findAndOrCustomer failed:", err);
                throw err;
            }
        }

        async function addCustomer(customerName, mobile, email) {
            const params = new URLSearchParams({ customer_name: customerName, email, phone: mobile }).toString();

            const request = {
                url: "https://restapi.payplus.co.il/api/v1.0/Customers/Add",
                body: params,
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                    "Authorization": '{"api_key":"70f59af4-73fe-4e1c-bdac-b759eb67149c","secret_key":"239409f8-99bd-40db-af22-73abf9bf0127"}',
                },
            };

            try {
                const apiResponse = await ZOHO.CRM.HTTP.post(request);
                const parsedResponse = typeof apiResponse === "string" ? JSON.parse(apiResponse) : apiResponse;

                if (parsedResponse && parsedResponse.results && parsedResponse.results.status.toLowerCase() === 'success' && parsedResponse.data && parsedResponse.data.customer_uid) {
                    return parsedResponse.data.customer_uid;
                } else {
                    console.error("[ERROR] Failed to add customer:", apiResponse);
                    throw new Error("Failed to add customer.");
                }
            } catch (err) {
                console.error("[ERROR] addCustomer failed:", err);
                throw err;
            }
        }
    }
};
