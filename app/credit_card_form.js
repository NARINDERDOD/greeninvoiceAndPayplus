const credit_card_form = {

    run: function (invoiceList, withouttax, totalt, finalGrandTotal) {

        console.log("Running credit_card_form function with data:", invoiceList, withouttax, totalt, finalGrandTotal);



        var currency = "ILS";

        var totalAmount = "";
        if (totalt !== null) {

            // Round the amount to two decimal places
            var roundedAmount = Math.round(withouttax * 100) / 100;

            // Calculate tax and total amount
            var taxRate = 0.18;
            var taxAmount = roundedAmount * taxRate;
            totalAmount = roundedAmount + taxAmount;
        } else {


            totalAmount = finalGrandTotal;




        }


        var contact_id = invoiceList[0].contactId;
     

        console.log("Contacts contact_id " + contact_id);
        ZOHO.CRM.API.getRecord({
            Entity: "Contacts", approved: "both", RecordID: contact_id
        }).then(function (response) {

            console.log("Contacts data " + JSON.stringify(response));

            var contactData = response.data[0] || {};
            console.log(" data " + JSON.stringify(contactData));

            var mobile = contactData.Mobile || "039666666";
            var email = contactData.Email || "default@example.com";
            var customerName = contactData.Full_Name || "Customer";
  var numberofpayment = invoiceList[0].numberOfPayments ;

               console.log("numberofpayment " + numberofpayment);

            functionForCreditCard(contactData, mobile, email, customerName);
            functionForCardReader(contactData, mobile, email, customerName, totalAmount,numberofpayment);

        }).catch(function (err) {
            console.error("❌ Contact lookup failed:", err);
        });



    async function functionForCreditCard(contactData, mobile, email, customerName) {
    const customer = await findAndOrCustomer(customerName, mobile, email);

        console.log("customer", customer);

        if (!customer) {
            console.error("Failed to find or add customer.");
            showErrorMessage("Failed to find or add customer.");
        }

            document.getElementById("creditCardFormBtn").onclick = function () {

                // ✅ First, confirm with the user before proceeding
                if (!confirm("Are you sure you want to proceed with the Credit Card option?")) {
                    console.log("User canceled the Credit Card option.");
                    return; // Stop execution if user clicks "Cancel"
                }


                const widget = document.getElementById("paymentMethodWidget");
                widget.style.display = "block";
                widget.scrollIntoView({ behavior: "smooth", block: "start" });

                const outputEl = document.getElementById("invoiceOutput");

                // Show the loader and hide the button initially
                document.getElementById("invoiceOutput").style.display = "block";
                document.getElementById("cancelProcessBtn").style.display = "none";

            const customerData = {
                customer_name: customerName,
                email: email,
                phone: mobile,
                uid: customer || "",

            };


            console.log("customerData", customerData);



             var body = {
                payment_page_uid: "4b890ceb-9ca8-4be7-89a0-3a567ca640e0",
                amount: totalAmount.toFixed(2),
                currency_code: currency,
                sendEmailApproval: true,
                sendEmailFailure: true,
                charge_method: 1,
                customer: {
                    uid: customer,
                    customer_name: customerName,
                    email: email,
                    phone:mobile
                }
            };

            console.log(" Payment link params:", body);

                var request = {
                    url: "https://restapi.payplus.co.il/api/v1.0/PaymentPages/generateLink",
                    body: body,
                    headers: {
                    "Content-Type": "application/json",
                    "Authorization": '{"api_key":"70f59af4-73fe-4e1c-bdac-b759eb67149c","secret_key":"239409f8-99bd-40db-af22-73abf9bf0127"}'
                    }
                };

                ZOHO.CRM.HTTP.post(request).then(function (apiResponse) {
                    const parsed = typeof apiResponse === "string" ? JSON.parse(apiResponse) : apiResponse;
                    console.log("✅ Payment link response:", parsed);

                    if (parsed.results && parsed.results.status.toLowerCase() === "success") {
                        const paymentLink = parsed.data.payment_page_link;
                        const pageRequestUid = parsed.data.page_request_uid;
                        console.log("✅ Payment Page Link:", paymentLink);

                        outputEl.innerHTML = `
                      <div class="zoho-dots-loader">
                        <span class="dot red"></span>
                        <span class="dot green"></span>
                        <span class="dot blue"></span>
                        <span class="dot orange"></span>
                        <span style="margin-left: 8px;">Waiting for payment result...</span>
                      </div>
                    `;


                        //   resizeToContent(outputEl, 90); // Adjust the extra space as needed

                        // Show the cancel button after the loader is visible
                        document.getElementById("cancelProcessBtn").style.display = "block";



                        // Function to add the Cancel Process button

                        document.getElementById('cancelProcessBtn').addEventListener('click', function () {
                            console.log("Cancel button clicked");

                            var expireUrl = {
                                url: "https://restapi.payplus.co.il/api/v1.0/PaymentPages/Disable/" + pageRequestUid,
                                headers: {
                                    "Content-Type": "application/x-www-form-urlencoded",
                                    "Authorization": '{"api_key":"70f59af4-73fe-4e1c-bdac-b759eb67149c","secret_key":"239409f8-99bd-40db-af22-73abf9bf0127"}'
                                }
                            };

                            // Call the expireUrl API to disable the payment link
                            ZOHO.CRM.HTTP.post(expireUrl)
                                .then(function (response) {
                                    console.log("Payment link disabled:", response);


                                    // Clear the loader message
                                    outputEl.innerHTML = '';
                                    document.getElementById("cancelProcessBtn").style.display = "none";

                                    // Show the widget-container again after disabling the payment link


                                    const widgetContainer = document.querySelector('.widget-container');


                                })
                                .catch(function (error) {
                                    console.error("Error disabling payment link:", error);
                                });

                            clearTimeout(pollingTimeout);  // Stop polling if the button is pressed

                            document.getElementById("payWithPayPlusBtn").style.display = "inline-block";


                        });

                        window.open(paymentLink, "_blank");
                        document.querySelector(".widget-container").style.display = "none";


                        var statusParams = [
                            "payment_request_uid=" + encodeURIComponent(pageRequestUid),
                        ].join("&");

                        var statusRequest = {
                            url: "https://restapi.payplus.co.il/api/v1.0/PaymentPages/ipn",
                            body: statusParams,
                            headers: {
                                "Content-Type": "application/x-www-form-urlencoded",
                                "Authorization": '{"api_key":"70f59af4-73fe-4e1c-bdac-b759eb67149c","secret_key":"239409f8-99bd-40db-af22-73abf9bf0127"}'
                            }
                        };

                        let attempts = 0;
                        const maxAttempts = 60;
                        let pollingTimeout;  // Variable to hold the timeout ID for polling

                        function pollStatus() {
                            console.log(`🔄 Checking payment status (Attempt ${attempts + 1})...`);
                            ZOHO.CRM.HTTP.post(statusRequest)
                                .then(function (statusResp) {
                                    const resp = typeof statusResp === "string" ? JSON.parse(statusResp) : statusResp;
                                    console.log("Status checker response:", resp);

                                    if (resp.results && resp.results.status.toLowerCase() === "success" && resp.data && resp.data.status === "approved") {

                                        outputEl.innerHTML = `
                                    <div style="text-align: center;">
<img src="success.png" alt="Success" style="width: 100px; height: 90px; margin: 0 auto 10px auto; display: block;">
                                    <div>✅ Payment successful!</div>
                                    <div>Transaction UID: <strong>${resp.data.transaction_uid}</strong></div>
                                    <div>Transaction Number : <strong>${resp.data.number}</strong></div></div>`;




                                        clearTimeout(pollingTimeout);

                                        // Define variables from resp.data
                                        var TransactionUID = resp.data.transaction_uid;
                                        var PageRequestUID = resp.data.page_request_uid;
                                        var IsMultipleTransaction = resp.data.is_multiple_transaction;
                                        var Type = resp.data.type;
                                        var Method = resp.data.method;
                                        var Number = resp.data.number;
                                        var Date = resp.data.date;
                                        var Status = resp.data.status;
                                        var StatusCode = resp.data.status_code;
                                        var StatusDescription = resp.data.status_description;
                                        var Amount = resp.data.amount;
                                        var Currency = resp.data.currency;
                                        var CreditTerms = resp.data.credit_terms;
                                        var NumberOfPayments = resp.data.number_of_payments;
                                        var ApprovalNum = resp.data.approval_num;
                                        var VoucherNum = resp.data.voucher_num;
                                        var CustomerUID = resp.data.customer_uid;
                                        var CustomerEmail = resp.data.customer_email;
                                        var CompanyName = resp.data.company_name;
                                        var CompanyRegistrationNumber = resp.data.company_registration_number;
                                        var TerminalUID = resp.data.terminal_uid;
                                        var TerminalName = resp.data.terminal_name;
                                        var TerminalMerchantNumber = resp.data.terminal_merchant_number;
                                        var CashierUID = resp.data.cashier_uid;
                                        var CashierName = resp.data.cashier_name;
                                        var FourDigits = resp.data.four_digits;
                                        var ExpiryMonth = resp.data.expiry_month;
                                        var ExpiryYear = resp.data.expiry_year;
                                        var CardHolderName = resp.data.card_holder_name;
                                        var CardBin = resp.data.card_bin;
                                        var TokenUID = resp.data.token_uid;
                                        var RrnEmv = resp.data.rrn_emv;
                                        var ClearingName = resp.data.clearing_name;
                                        var BrandName = resp.data.brand_name;
                                        var IssuerName = resp.data.issuer_name;


                                        // ✅ Console log each value
                                        console.log("TransactionUID:", TransactionUID);
                                        console.log("DateTime:", Date);
                                        console.log("Status:", Status);
                                        console.log("StatusDescription:", StatusDescription);
                                        console.log("Amount:", Amount);
                                        console.log("Currency:", Currency);
                                        console.log("CustomerEmail:", CustomerEmail);
                                        console.log("FourDigits:", FourDigits);
                                        console.log("ExpiryMonth:", ExpiryMonth);
                                        console.log("ExpiryYear:", ExpiryYear);
                                        console.log("ApprovalNum:", ApprovalNum);
                                        console.log("CompanyName:", CompanyName);
                                        console.log("TerminalName:", TerminalName);
                                        console.log("CashierName:", CashierName);
                                        console.log("BrandName:", BrandName);
                                        console.log("IssuerName:", IssuerName);
                                        console.log("NumberOfPayments:", NumberOfPayments);
                                        console.log("Number:", Number);

                                        const cardType = getCardTypeFromBIN(CardBin);
                                        const paymentType = ["כרטיס אשראי (Credit card)"];

                                        scriptForReceipt.run(
                                            Amount,
                                            cardType,
                                            FourDigits,
                                            paymentType[0],    // <-- unwrap the string
                                            NumberOfPayments

                                        );




                                        // // Populate fields in the create page
                                        // ZOHO.CRM.UI.Record.populate({
                                        //     Payment_Process_ID: Number,
                                        //     Status: Status,
                                        //     createinvoice1__Response: StatusDescription,
                                        //     createinvoice1__Credit_Card_Type: cardType,
                                        //     createinvoice1__Amount_of_Credit_Card: totalAmount.toFixed(2),
                                        //     createinvoice1__Receipt_Type: ["כרטיס אשראי (Credit card)"],
                                        //     createinvoice1__Credit_Card_Number: FourDigits,
                                        //     createinvoice1__Created_By_Button0:"Credit Card",
                                        //     Installments: String(NumberOfPayments).trim()
                                        // }).then(function (data) {
                                        //     console.log("✅ setData response:", data);
                                        // });



                                        // HIDE cancelProcessBtn
                                        document.getElementById("cancelProcessBtn").style.display = "none";

                                    }else if (resp.results && resp.results.status.toLowerCase() === "success" && resp.data && (resp.data.status === "" || resp.data.status === "rejected")) {

                                    outputEl.innerHTML = `
                                    <div style="text-align: center;">
                                    <img src="rejected.png" alt="reject" style="width: 100px; height: 90px; margin-bottom: 10px;">
                                    <div>✅ Payment Rejected!</div>
                                    <div>Transaction Number : <strong>${resp.data.number}</strong></div></div>`;

                                } else if (attempts < maxAttempts) {
                                        attempts++;
                                        pollingTimeout = setTimeout(pollStatus, 5000);  // Re-run polling with a timeout
                                    } else {
                                        // Disable Payment Link Request if not paid within 5 minutes
                                        outputEl.textContent = "⚠ Timed out waiting for payment approval. Disabling payment link...";

                                        var expireUrl = {
                                        url: "https://restapi.payplus.co.il/api/v1.0/PaymentPages/Disable/" + pageRequestUid,
                                        headers: {
                                            "Content-Type": "application/x-www-form-urlencoded",
                                            "Authorization": '{"api_key":"70f59af4-73fe-4e1c-bdac-b759eb67149c","secret_key":"239409f8-99bd-40db-af22-73abf9bf0127"}'
                                        }
                                    };

                                        ZOHO.CRM.HTTP.post(expireUrl)
                                            .then(function (disableResp) {
                                                console.log("✅ Payment link disabled response:", disableResp);
                                                outputEl.innerHTML += "<br>✅ Payment link has been disabled.";



                                                // HIDE cancelProcessBtn
                                                document.getElementById("cancelProcessBtn").style.display = "none";
                                            })
                                            .catch(function (err) {
                                                console.error("❌ Failed to disable payment link:", err);
                                                outputEl.innerHTML += "<br>⚠ Could not disable payment link. Please disable manually.";
                                            });
                                    }
                                })
                                .catch(function (err) {
                                    console.error("❌ Status request failed:", err);
                                    if (attempts < maxAttempts) {
                                        attempts++;
                                        pollingTimeout = setTimeout(pollStatus, 5000);  // Re-run polling
                                    } else {
                                        outputEl.textContent = "⚠ Could not confirm payment status after multiple attempts.";
                                    }
                                });
                        }

                        setTimeout(pollStatus, 5000); // Start polling after initial delay

                    } else {
                        console.error("❌ Failed to generate payment link", parsed);
                        outputEl.textContent = "❌ Failed to generate payment link.";
                    }

                }).catch(function (err) {
                    console.error("❌ Payment link request failed:", err);
                    outputEl.textContent = "❌ Could not generate payment link. Please try again.";
                });
            };

        };




        function resizeToContent() {
            const contentHeight = Math.max(
                document.body.scrollHeight,
                document.documentElement.scrollHeight
            );

            ZOHO.CRM.UI.Resize({ height: contentHeight + 20, width: 900 });
            console.log(`Resizing to content height (+${extra}px):`, contentHeight);

        }




        function getCardTypeFromBIN(bin) {
            if (!bin) return "Unknown (לא ידוע)";

            if (/^4/.test(bin)) return "Visa (ויזה)";
            if (/^5[1-5]/.test(bin)) return "Mastercard (מאסטרקארד)";
            if (/^3[47]/.test(bin)) return "American Express (אמריקן אקספרס)";
            if (/^6(?:011|5)/.test(bin)) return "Diners (דיינרס)";

            // Optional: Isracard is typically a local issuer, not a card network,
            // you can match it via issuer_name instead
            return "Unknown (לא ידוע)";
        }

        function functionForCardReader(contactData, mobile, email, customerName, totalAmount,numberofpayment) {

            console.log("📌 Attaching cardReaderBtn onclick");

            document.getElementById("cardReaderBtn").onclick = function () {

                if (confirm("Are you sure you want to proceed with the Card Reader?")) {



                    // User clicked "Yes"
                    // Proceed with Card Reader logic


                    const outputEl = document.getElementById("invoiceOutput");
                    if (outputEl) {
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
                    } else {
                        console.error("❌ invoiceOutput element not found");
                    }
                    console.log("✅ Output element found:", outputEl);

                    // Run the code from evm.js
                    if (typeof evm !== "undefined") {
                        evm.run(contactData, mobile, email, customerName, totalAmount,numberofpayment);  // Assuming 'run' accepts these parameters
                    } else {
                        console.error("evm.js is not loaded properly.");
                    }

                    console.log("User confirmed to proceed with Card Reader.");
                } else {
                    // User clicked "No"
                    console.log("User cancelled the Card Reader process.");
                }


            };

        };


  async function findAndOrCustomer(customerName, mobile, email) {



        const url = new URL("https://restapi.payplus.co.il/api/v1.0/Customers/View");
        const params = { email: email, take: "1" };
        console.log("finfd customer params:", params);

        Object.keys(params).forEach(key => url.searchParams.append(key, params[key]));

        const request = {
            url: url.toString(),
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                "Authorization": '{"api_key":"70f59af4-73fe-4e1c-bdac-b759eb67149c","secret_key":"239409f8-99bd-40db-af22-73abf9bf0127"}'
            }
        };
        try {
            const apiResponse = await ZOHO.CRM.HTTP.get(request);
            console.log("API Response:", apiResponse);

            // Ensure the response is parsed into an object
            const parsedResponse = typeof apiResponse === "string" ? JSON.parse(apiResponse) : apiResponse;
            console.log("API Response:", parsedResponse);

            // Check if the response contains customers and at least one customer
            if (parsedResponse && parsedResponse.customers && parsedResponse.customers.length > 0) {
                const existingCustomer = parsedResponse.customers[0];
                console.log("Existing Customer Found:", existingCustomer);
                const CustomerUid = existingCustomer.customer_uid;
                console.log("existCustomer UID:", CustomerUid);

                return CustomerUid;
            } else {
                console.log("No existing customer found. Proceeding with adding a new customer.");
                return await addCustomer(customerName, mobile, email);
            }
        } catch (err) {
            console.error("Request failed:", err);
            throw err;
        }
    }


    async function addCustomer(customerName, mobile, email) {
        const params = new URLSearchParams({
            customer_name: customerName,
            email: email,
            phone: mobile
        }).toString();

        const request = {
            url: "https://restapi.payplus.co.il/api/v1.0/Customers/Add",
            body: params,
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                "Authorization": '{"api_key":"70f59af4-73fe-4e1c-bdac-b759eb67149c","secret_key":"239409f8-99bd-40db-af22-73abf9bf0127"}'
            }
        };

        try {
            const apiResponse = await ZOHO.CRM.HTTP.post(request);

            // Ensure the response is parsed into an object
            const parsedResponse = typeof apiResponse === "string" ? JSON.parse(apiResponse) : apiResponse;
            console.log("API Response:", parsedResponse);

            // Check if the response is a success and has a customer_uid
            if (parsedResponse && parsedResponse.results && parsedResponse.results.status.toLowerCase() === 'success' && parsedResponse.data && parsedResponse.data.customer_uid) {
                const CustomerUid = parsedResponse.data.customer_uid;
                console.log("Customer Added:", parsedResponse);

                console.log("New Customer UID:", CustomerUid);

                return CustomerUid;
            } else {
                console.error("Failed to add customer. Response:", apiResponse);
                throw new Error("Failed to add customer.");
            }
        } catch (err) {
            console.error("Add Customer Request failed:", err);
            throw err; // Re-throw the error to be handled by the caller
        }
    }





    }
};