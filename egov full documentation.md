these are the documentation:

eGov SSO Widget — Usage Guide

A lightweight SSO widget for integrating eGovPH authentication into native web apps or React applications.



Installation on Native Web Apps

Add the required <meta> tags to your <head>, define a global success handler, then drop in the widget markup and script.



<!DOCTYPE html>

<html lang="en">

<head>

  <meta charset="UTF-8">

  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  <meta name="egov-environment" content="STAGING">

  <meta name="egov-client-id" content="YOUR_CLIENT_ID">

  <meta name="egov-sso-onsuccess" content="CUSTOM_ONSUCCESS_FUNCTION">

  <title>Your Library Demo</title>

  <script>

    function CUSTOM_ONSUCCESS_FUNCTION(exchange_code) {

      console.log(exchange_code);

    }

  </script>

</head>

<body style="padding: 10px;">

  <div style="width: 200px;">

    <div id="egov-sso-widget-button"></div>

  </div>

  <div id="egov-sso-widget-portal"></div>

  <script async defer src="https://widgets.e.gov.ph/egov-hackathon-sso-widget.js"></script>

</body>

</html>

What each piece does:



Element	Purpose

meta[name="egov-environment"]	STAGING

meta[name="egov-client-id"]	Your registered eGov client ID

meta[name="egov-sso-onsuccess"]	Name (string) of the global function invoked on successful login

#egov-sso-widget-button	Mount point for the sign-in button

#egov-sso-widget-portal	Mount point for the login modal/portal — required even though it stays empty until triggered

egov-hackathon-sso-widget.js	Widget script; must be loaded with async defer

⚠️ Both #egov-sso-widget-button and #egov-sso-widget-portal must be present in the DOM. The button mounts the trigger UI; the portal renders the authentication modal.



Configuration Reference

Config	Native (meta name)	React (prop)	Values

Environment	egov-environment	environment	STAGING

Client ID	egov-client-id	client_id	Your app’s registered client ID

Success callback	egov-sso-onsuccess	on_success_function	Function name (native) / function reference (React)

Handling the Success Callback

On successful authentication, the widget returns an exchange code — not a token. Exchange this code server-side for an access token; never perform the exchange directly from client-side JavaScript, since it typically requires your client secret.



function CUSTOM_ONSUCCESS_FUNCTION(exchange_code) {

  // Send exchange_code to your backend, e.g.:

  // POST /api/auth/egov/exchange { code: exchange_code }

}

Login Flow (Widget Preview)

When a user clicks the widget button, the #egov-sso-widget-portal renders the following steps in sequence:



1. Mobile number entry



The user lands on the eGovPH login screen and enters their mobile number (or switches to email via Use email).

Screenshot 2026-07-09 at 10.19.31 AM.png



2. OTP verification



A one-time password is sent via SMS. The user enters the 6-digit code, with a countdown before they can request a resend.



Screenshot 2026-07-09 at 10.19.07 AM.png



3. Account security notice



Before proceeding, the user sees a notice explaining that additional personal information may be collected for account security and verification.



Screenshot 2026-07-10 at 12.21.13 AM.png



4. MPIN entry



The user enters their 6-digit MPIN (passcode) to complete authentication. On success, the widget invokes your on_success_function / CUSTOM_ONSUCCESS_FUNCTION with the exchange code.



Screenshot 2026-07-09 at 10.18.49 AM.png



These screens are rendered entirely by the widget — you don’t need to build or style any of this UI yourself. The only integration points are the button mount, the portal mount, and the success callback.



Notes & Best Practices

Use STAGING during development/testing and switch to PRODUCTION only for live deployments.

Load the widget script with async defer to avoid blocking page render.

Keep the client ID environment-specific — staging and production typically use different client IDs.

The exchange code is single-use and short-lived; complete the token exchange immediately after receiving it.





Generate an eGov exchange code

Mint an exchange code for this app's partner using a test eGov identity — use it to test this integration.

Partner code

{{partner_code}}

Type a real value, or reference a variable like {{partner_code}}.



Test account

josie@yopmail.com

Generates Access Token

Documentation

Test

POST

{{base_url}}/api/token

Exchanges an authorization code for an access token using the eGov SSO service.



This endpoint is used as part of the OAuth 2.0 authorization code flow. After a user successfully authenticates and an exchange code is issued, the partner system calls this endpoint to obtain an access token that can be used to authenticate subsequent API requests.



Request Body

Field	Type	Required	Description

exchange_code	string	Yes	The authorization code received after user authentication.

scope	string	Yes	The requested scope. Use SSO_AUTHENTICATION for standard SSO login.

partner_code	string	Yes	The unique code identifying the partner/agency system.

partner_secret	string	Yes	The secret key associated with the partner account.

Responses

Status	Description

200 OK	Access token successfully generated.

403 Forbidden	The request is forbidden. This may occur if the partner credentials are invalid or the partner is not authorized.

422 Unprocessable Entity	The exchange code is invalid or has already been used/expired.

Notes

The exchange_code is single-use and expires after a short period.

Store the partner_secret securely and never expose it on the client side.

Use the returned access token in the Authorization header of subsequent requests.

Body · raw

Request body

{

  "exchange_code": "generated_exchange_code",

  "scope": "SSO_AUTHENTICATION",

  "partner_code": "{{partner_code}}",

  "partner_secret": "{{partner_secret}}"

}

Example request

cURL

curl --request POST \

  --url '{{base_url}}/api/token' \

  --header 'Content-Type: application/json' \

  --data '{

    "exchange_code": "generated_exchange_code",

    "scope": "SSO_AUTHENTICATION",

    "partner_code": "{{partner_code}}",

    "partner_secret": "{{partner_secret}}"

}'

Example responses



200

200 - Success



422

422 - Invalid Exchange Code



403

403 - Forbidden

Response body · 200 OK

{

  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJodHRwczovL3N0Zy1zdXBlcmFwcC1zc28ub3VlZy5pbmZvIiwiaWF0IjoxNzgzMzk3NDEyLjEwNDY0LCJzY29wZSI6IlNTT19BVVRIRU5USUNBVElPTiIsInBjIjoiVEVTVF9BR0VOQ1kiLCJ0a2kiOjY4LCJqdGkiOiJNVlBDQkVVVkNHUFpSIiwiZXhwIjoxNzgzNDAxMDEyfQ._zr4dq-hwNpVctc-Vm6j5cyVn98W0FOQS3fxY4UwNcE"

}







SSO Authentication

Documentation

Test

POST

{{base_url}}/api/partner/sso_authentication

SSO Authentication

Resolves the authenticated user’s profile for a partner application via Single Sign-On (SSO). Call this after obtaining an access token from POST /api/token.



Authorization

Type	Details

Bearer Token	Pass the access token in the Authorization header: Bearer {{access_token}}

Request Body

None — this endpoint takes no request body. The caller is identified entirely by the bearer access token.



Responses

Status	Meaning

200 OK	Authentication successful. Returns the authenticated citizen’s profile (personal details, national ID, passport, etc.).

401 Unauthorized	The access token is missing, invalid, or expired.

Notes

Obtain the access token first from POST /api/token.

Authorization

Bearer token

Authorization: Bearer {{access_token}}

Example request

cURL

curl --request POST \

  --url '{{base_url}}/api/partner/sso_authentication' \

  --header 'Authorization: Bearer {{access_token}}'

Example responses



200

200 - Success



401

401 - Unauthorized

Response body · 200 OK

{

  "status": 200,

  "message": "OK",

  "data": {

    "uniqid": "MVPCBEUVCGPZR",

    "email": "josie@yopmail.com",

    "birth_date": "1990-01-01",

    "first_name": "JOSIE",

    "middle_name": "SANTOS",

    "last_name": "DELA CRUZ",

    "suffix": null,

    "gender": "female",

    "nationality": "Filipino",

    "photo": "https://staging-files.oueg.info/staging/9e2be7f8-9853-43a2-8b8b-a216a3585951.png",

    "mobile": "+639090000000",

    "address": "1123 RIZAL ST., POBLACION, CITY OF ALAMINOS, PANGASINAN, PHILIPPINES",

    "street": "1123 RIZAL ST.",

    "barangay": "POBLACION",

    "municipality": "CITY OF ALAMINOS",

    "region": "REGION I (ILOCOS REGION)",

    "province": "PANGASINAN",

    "country": "Philippines",

    "country_alpha_2_code": "PH",

    "country_alpha_3_code": "PHL",

    "postal": null,

    "address_line_2": null,

    "barangay_code": "0105503021",

    "province_code": "0105500000",

    "municipality_code": "0105503000",

    "region_code": "0100000000",

    "country_id": 175,

    "foreign_address": null,

    "signature": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",

    "signature_url": "https://egov-stg.s3.ap-southeast-1.amazonaws.com/tmp/signatures/zgy3rLuiH6JlUYJI.png?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAZWODBTF4Y7BXD5PN%2F20260707%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20260707T041319Z&X-Amz-SignedHeaders=host&X-Amz-Expires=3600&X-Amz-Signature=fd22afc50e85f59ace23bece0c2f625da8de4fb1769b9928a28a0883084136e0",

    "additional_information": {

      "health_data": {

        "weight": "55",

        "height": "168",

        "eyes_color": "Black",

        "complexion": "WHITE"

      },

      "birth_place": {

        "birth_country": "Philippines",

        "birth_province": "PANGASINAN",

        "birth_municipality": "CITY OF ALAMINOS"

      },

      "other_personal_information": {

        "marital_status": "Single",

        "religion": "N/A"

      },

      "mother_details": {

        "mother_maiden_lastname": "SANTOS",

        "mother_maiden_firstname": "MARIE",

        "mother_maiden_middlename": "GARCIA",

        "mother_birthdate": "2021-03-18"

      },

      "father_details": {

        "father_lastname": "N/A",

        "father_firstname": "N/A",

        "father_birthdate": "1978-10-09"

      },

      "emergency_information": {

        "emergency_name": "MARK DELA CRUZ",

        "emergency_contact": "+63 9090000010",

        "emergency_relationship": "Parent"

      },

      "industry": {

        "industry": "Professional, Scientific and Technical Activities"

      },

      "occupation": {

        "occupation": "Software And Applications Developers And Analyst Not Elsewhere Classified"

      },

      "expected_salary": {

        "expected_salary": "130,001-180,000"

      },

      "educational_attainment": [

        {

          "level": "Master",

          "school": "AMA Computer College-Pangasinan",

          "from": "2008",

          "educational_background": "INFORMATION TECHNOLOGY",

          "to": "2012"

        }

      ]

    },

    "passport": {

      "first_name": "Josie",

      "middle_name": "SANTOS",

      "last_name": "Dela Cruz",

      "suffix": null,

      "gender": "female",

      "birth_date": "1990-01-01",

      "passport_number": "PN1234567",

      "place_issued": "Philippines",

      "issued_date": "2023-08-29",

      "expiry_date": "2030-08-29"

    },

    "national_id": {

      "code": "XXX001",

      "pcn": "9639954762664080",

      "face_url": "https://egov-cdn-stg.oueg.info/uploads/profile_merchants/7c0976e2-a60f-46eb-a97a-999e60e0a1eb",

      "signature": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="

    },

    "tin_id": null

  }

}







Face Liveness Web SDK Integration Guide

The eVerify Face Liveness Web SDK allows Relying Parties (RPs) to perform biometric face liveness checks on client applications. A successful liveness check generates a session ID and a temporary URL of the captured face image, which are then passed to the eVerify backend query/verification endpoints.



1. Import the SDK

Add the official eVerify Face Liveness Web SDK script tag to your web application’s HTML structure (e.g., inside the <head> or <body> tag).



<script src="https://hackathon-everify-face-liveness.e.gov.ph/js/everify-liveness-sdk.min.js"></script>

2. Initialize and Start the Check

Call the window.eKYC().start() promise function, passing your client application’s Public API Key to initialize the verification window.



window.eKYC().start({

    pubKey: "YOUR_PUBLIC_API_KEY"

})

.then((response) => {

    // Face liveness verification completed successfully

    console.log("Liveness check response:", response);

    

    const sessionId = response.result.session_id;

    const photoUrl = response.result.photo_url;

    

    // Now send sessionId or photoUrl to your backend to verify against demographics or QR codes.

})

.catch((error) => {

    // Handle error or user cancellation

    console.error("Liveness check error or cancelled:", error);

});

3. SDK Response Payload

On success, the SDK resolves with the following JSON structure:



{

    "status": "COMPLETED",

    "result": {

        "photo": "data:image/jpeg;base64,...",

        "session_id": "a1b3fae6-af74-4896-bd58-32a81604de01",

        "photo_url": "https://liveness.photo.url/image.jpg?expires=123"

    }

}

Property Description

Property	Type	Description

status	string	The status of the session. E.g., COMPLETED.

result.photo	string	A base64-encoded string representing the captured selfie.

result.session_id	string (UUID)	The unique identifier for the completed liveness session.

result.photo_url	string	A secure temporary URL pointing to the captured face image.

4. Submitting Biometrics to eVerify API

Once your frontend has obtained the session_id, you should send it to your backend. Your backend will then call the eVerify query/verification endpoints.



Pass the face_liveness_session_id directly in the payload:



{

    "first_name": "Juan",

    "middle_name": "Santos",

    "last_name": "Dela Cruz",

    "suffix": "JR",

    "birth_date": "1989-09-12",

    "face_liveness_session_id": "a1b3fae6-af74-4896-bd58-32a81604de01"

}

5. Full HTML Integration Example

Here is a minimal HTML file demonstrating the complete integration of the Face Liveness Web SDK:



<!DOCTYPE html>

<html>

<head>

    <title>eVerify Face Liveness Integration</title>

    <!-- Load the official eVerify Face Liveness Web SDK -->

    <script src="https://hackathon-everify-face-liveness.e.gov.ph/js/everify-liveness-sdk.min.js"></script>

</head>

<body>



    <button onclick="startVerification()">Verify Identity</button>

    <pre id="output"></pre>



    <script>

        function startVerification() {

            window.eKYC().start({

                // Replace with your actual Public API Key

                pubKey: "YOUR_PUBLIC_API_KEY"

            })

            .then((response) => {

                document.getElementById('output').textContent = JSON.stringify(response, null, 2);

            })

            .catch((error) => {

                document.getElementById('output').textContent = JSON.stringify(error, null, 2);

            });

        }

    </script>



</body>

</html>





NIDAS eVerify Authentication Services (National ID) REST API for Relying Parties — Tier 1 and Tier 2 identity authentication.



Flow: (1) obtain an access_token from the Authentication endpoint, (2) secure a face_liveness_session_id via the Face Liveness Web SDK, (3) submit demographics + face_liveness_session_id to the Verify endpoint.



Authenticate (Generate Access Token)

Documentation

Test

POST

{{base_url}}/api/auth

Generates a server-to-server access_token for the NIDAS eVerify API. Every call to the verification endpoints requires this token.



Request Body

Field	Type	Required	Description

client_id	string	Yes	Your assigned API Client ID.

client_secret	string	Yes	Your assigned API Client Secret.

Responses

Status	Description

200 OK	Access token successfully generated.

403 Forbidden	Invalid client credentials.

Notes

Use the returned access_token as a Bearer token in the Authorization header of the verify endpoints.



Store client_secret securely and never expose it on the client side.



Body · raw

Request body

{

  "client_id": "{{client_id}}",

  "client_secret": "{{client_secret}}"

}

Example request

cURL

curl --request POST \

  --url '{{base_url}}/api/auth' \

  --header 'Content-Type: application/json' \

  --data '{

    "client_id": "{{client_id}}",

    "client_secret": "{{client_secret}}"

}'

Example responses



200

200 - Success



403

403 - Forbidden

Response body · 200 OK

{

  "data": {

    "access_token": "eyJ0eXAiOiJKV1Qi...",

    "token_type": "Bearer",

    "expires_at": "1724223772"

  }

}



NIDAS eVerify Authentication Services (National ID) REST API for Relying Parties — Tier 1 and Tier 2 identity authentication.



Flow: (1) obtain an access_token from the Authentication endpoint, (2) secure a face_liveness_session_id via the Face Liveness Web SDK, (3) submit demographics + face_liveness_session_id to the Verify endpoint.



Start a face liveness session

Run eVerify's Face Liveness check and capture a session id to test this integration.

Public API key

{{public_api_key}}

Get this from "View API Credentials" on your dashboard. Type a real value, or reference a variable like {{public_api_key}}.



Verify Personal Information

Documentation

Test

POST

{{base_url}}/api/query

Compares the user’s demographic input and biometrics (Face Liveness) against the NIDAS database.



Headers

Header	Value

Authorization	Bearer <access_token>

Request Body

Field	Type	Required	Description

first_name	string	Yes	

middle_name	string	No	

last_name	string	Yes	

suffix	string	No	

birth_date	string (YYYY-MM-DD)	Yes	

face_liveness_session_id	string (UUID)	Yes	The session_id from the Liveness Web SDK.

Notes

face_liveness_session_id is secured via the eVerify Face Liveness Web SDK: call window.eKYC().start({ pubKey }) and pass the returned result.session_id as face_liveness_session_id.

Authorization

Bearer token

Authorization: Bearer {{access_token}}

Body · raw

Request body

{

  "first_name": "Juan",

  "middle_name": "Santos",

  "last_name": "Dela Cruz",

  "suffix": "JR",

  "birth_date": "1989-09-12",

  "face_liveness_session_id": "a1b3fae6-af74-4896-bd58-32a81604de01"

}

Example request

cURL

curl --request POST \

  --url '{{base_url}}/api/query' \

  --header 'Authorization: Bearer {{access_token}}' \

  --header 'Content-Type: application/json' \

  --data '{

    "first_name": "Juan",

    "middle_name": "Santos",

    "last_name": "Dela Cruz",

    "suffix": "JR",

    "birth_date": "1989-09-12",

    "face_liveness_session_id": "a1b3fae6-af74-4896-bd58-32a81604de01"

}'

Example responses



200

200 - Success



401

401 - Unauthorized

Response body · 200 OK

{

  "data": {

    "code": "AAA000",

    "token": "268259975162549530929556586925358978",

    "reference": "3013490625984368",

    "face_url": "https://liveness.photo.url/image.jpg?expires=123",

    "full_name": "JUAN SANTOS DELA CRUZ",

    "first_name": "JUAN",

    "middle_name": "SANTOS",

    "last_name": "DELA CRUZ",

    "suffix": null,

    "gender": "Male",

    "marital_status": "Single",

    "blood_type": "A",

    "email": "N/A",

    "mobile_number": "639090000000",

    "birth_date": "1990-01-01",

    "full_address": "123 Sample Street, Sample Barangay, Sample City, Sample Province, Philippines, 1000",

    "address_line_1": "123 Sample Street",

    "address_line_2": null,

    "barangay": "Sample Barangay",

    "municipality": "Sample City",

    "province": "Sample Province",

    "country": "Philippines",

    "postal_code": "1000",

    "present_full_address": "123 Sample Street, Sample Barangay, Sample City, Sample Province, Philippines, 1000",

    "present_address_line_1": "123 Sample Street",

    "present_address_line_2": null,

    "present_barangay": "Sample Barangay",

    "present_municipality": "Sample City",

    "present_province": "Sample Province",

    "present_country": "Philippines",

    "present_postal_code": "1000",

    "residency_status": "N/A",

    "place_of_birth": "Sample City, Sample Province",

    "pob_municipality": "Sample City",

    "pob_province": "Sample Province",

    "pob_country": "Philippines"

  },

  "meta": {

    "tier_level": "Tier II",

    "result_grade": 1

  }

}





NIDAS eVerify Authentication Services (National ID) REST API for Relying Parties — Tier 1 and Tier 2 identity authentication.



Flow: (1) obtain an access_token from the Authentication endpoint, (2) secure a face_liveness_session_id via the Face Liveness Web SDK, (3) submit demographics + face_liveness_session_id to the Verify endpoint.



QR Check

Documentation

Test

POST

{{base_url}}/api/query/qr/check

Checks and decodes the scanned National ID QR code value. Decrypts and returns the verified demographics stored inside the QR code.



Headers

Header	Value

Authorization	Bearer <access_token>

Request Body

Field	Type	Required	Description

value	string	Yes	Raw string value scanned from the National ID QR code.

Responses

Status	Description

200 OK	Valid QR code. Returns decrypted profile data.

422 Unprocessable Content	Invalid QR code format.

Authorization

Bearer token

Authorization: Bearer {{access_token}}

Body · raw

Request body

{

  "value": "RAW_QR_CODE_VALUE"

}

Example request

cURL

curl --request POST \

  --url '{{base_url}}/api/query/qr/check' \

  --header 'Authorization: Bearer {{access_token}}' \

  --header 'Content-Type: application/json' \

  --data '{

    "value": "RAW_QR_CODE_VALUE"

}'

Example responses



200

200 - Success (Philsys Card Number)



200

200 - Success (Digital ID)



200

200 - Success (National ID Signed)



200

200 - Success (ePhilId)



200

200 - Success (Philsys Card)



422

422 - Unprocessable Content

Response body · 200 OK

{

  "data": {

    "pcn": "1234-1234-1234-1234"

  },

  "meta": {

    "qr_type": "Philsys Card Number"

  }

}





NIDAS eVerify Authentication Services (National ID) REST API for Relying Parties — Tier 1 and Tier 2 identity authentication.



Flow: (1) obtain an access_token from the Authentication endpoint, (2) secure a face_liveness_session_id via the Face Liveness Web SDK, (3) submit demographics + face_liveness_session_id to the Verify endpoint.



QR Verify

Documentation

Test

POST

{{base_url}}/api/query/qr

Performs full identity verification using the scanned National ID QR code value and matching biometrics (Face Liveness).



Headers

Header	Value

Authorization	Bearer <access_token>

Request Body

Field	Type	Required	Description

value	string	Yes	Raw string value scanned from the National ID QR code.

face_liveness_session_id	string (UUID)	Yes	The session_id from the Liveness Web SDK.

Responses

Status	Description

200 OK	Verification processed successfully. Returns profile data if matched.

Authorization

Bearer token

Authorization: Bearer {{access_token}}

Body · raw

Request body

{

  "value": "RAW_QR_CODE_VALUE",

  "face_liveness_session_id": "a1b3fae6-af74-4896-bd58-32a81604de01"

}

Example request

cURL

curl --request POST \

  --url '{{base_url}}/api/query/qr' \

  --header 'Authorization: Bearer {{access_token}}' \

  --header 'Content-Type: application/json' \

  --data '{

    "value": "RAW_QR_CODE_VALUE",

    "face_liveness_session_id": "a1b3fae6-af74-4896-bd58-32a81604de01"

}'

Example responses



200

200 - Success (Matched)



200

200 - Unverified (Face Mismatch)

Response body · 200 OK

{

  "data": {

    "code": "AAA001",

    "token": "TOKEN-1",

    "reference": "1234123412341324",

    "face_url": "https://ekycbucket.s3.ap-southeast-1.amazonaws.com/954/faces/4923973421832871.jpg?...",

    "full_name": "JUAN SANTOS DELA CRUZ",

    "first_name": "JUAN",

    "middle_name": "SANTOS",

    "last_name": "DELA CRUZ",

    "suffix": "JR",

    "gender": "Male",

    "marital_status": "Single",

    "blood_type": "Unknown",

    "email": "email@email.com",

    "mobile_number": "639661231231",

    "birth_date": "1989-09-12",

    "full_address": "FULL ADDRESS",

    "address_line_1": "LINE 1",

    "address_line_2": "LINE 2",

    "barangay": "BARANGAY",

    "municipality": "MUNICIPALITY",

    "province": "PROVINCE",

    "country": "Philippines",

    "postal_code": "1234",

    "present_full_address": "PRESENT FULL ADDRESS",

    "present_address_line_1": "PRESENT LINE 1",

    "present_address_line_2": "PRESENT LINE 2",

    "present_barangay": "PRESENT BARANGAY",

    "present_municipality": "PRESENT MUNICIPALITY",

    "present_province": "PRESENT PROVINCE",

    "present_country": "Philippines",

    "present_postal_code": "1234",

    "residency_status": "N/A",

    "place_of_birth": "PLACE, OF, BIRTH",

    "pob_municipality": "POB MUNICIPALITY",

    "pob_province": "POB PROVINCE",

    "pob_country": "Philippines"

  },

  "meta": {

    "tier_level": "Tier II",

    "result_grade": 1

  }

}



Push SMS
Documentation
Test
POST
{{base_url}}/messaging/v1/sms/push
Sends an SMS message to a recipient number.

Headers
Header	Value	Required	Description
X-EMESSAGE-Auth	<API-TOKEN>	Yes	eMessage API auth token.
Content-Type	application/json	Yes	Request body is JSON.
Body Parameters
Field	Type	Required	Description
number	string	Yes	Recipient mobile number in E.164 format, e.g. +639090000000.
message	string	Yes	The SMS message body.
Headers
Key	Value	Description
X-EMESSAGE-Auth	{{api_token}}	
eMessage API auth token.

Body · raw
Request body
{
  "number": "+639090000000",
  "message": "Test message"
}
Example request
cURL
curl --request POST \
  --url '{{base_url}}/messaging/v1/sms/push' \
  --header 'X-EMESSAGE-Auth: {{api_token}}' \
  --header 'Content-Type: application/json' \
  --data '{
    "number": "+639090000000",
    "message": "Test message"
}'
Example responses

201
201 - Created

400
400 - Bad Request

422
422 - Unprocessable Entity
Response body · 201 Created
{
  "data": {
    "message": "SMS was successfully created."
  }
}



Generate Access Token
Documentation
Test
POST
{{base}}/api/v1/egov/integration/token
Generates a short-lived access token for authenticating with the eGov API Docs. The token is automatically saved to the access_token environment variable upon a successful response.

Request Body
Field	Type	Required	Description
access_code	string	Yes	The unique access code issued to your team for the hackathon. Stored in the access_code environment variable.
Response
On success, the API returns a JSON object containing an access_token field. This token must be included as a Bearer token in the Authorization header for all subsequent authenticated requests.

Notes
The base environment variable must be set to the correct API base URL before sending this request.

The test script automatically stores the returned access_token into the hackathon_token environment variable for reuse across other requests.

Body · raw
Request body
{
  "access_code": "{{access_code}}"
}
Example request
cURL
curl --request POST \
  --url '{{base}}/api/v1/egov/integration/token' \
  --header 'Content-Type: application/json' \
  --data '{
    "access_code": "{{access_code}}"
}'
Example responses

200
Generate Access Token - Success

401
Generate Access Token - Error
Response body · 200 OK
{
  "access_token": "bebaddec-de7e-4d4e-91b1-ae3a73544b22",
  "expires_in_seconds": 28800,
  "credits_total": 200,
  "credits_remaining": 200
}


AI Assistant
Documentation
Test
POST
{{base}}/api/v1/egov/integration/ai_assistant/generate
AI Assistant
Generates an AI-powered response to a user’s query about eGov services. This endpoint accepts a natural language prompt and a category/country code, then returns a contextually relevant answer scoped to the specified eGov service region.

Authentication
This endpoint requires a Bearer Token.

Key	Value
Type	Bearer Token
Token	{{hackathon_token}}
Ensure the hackathon_token variable is set in your active environment before sending requests.

Request Body
Content-Type: application/json

Field	Type	Required	Description
prompt	string	✅ Required	The user’s natural language question or query directed to the AI assistant (e.g., "how can i get my digital tin id here in egov").
category	string	✅ Required	The category or country code used to scope the AI response to the relevant eGov service context (e.g., "PH" for Philippines).
Example Request Body:

{
    "prompt": "how can i get my digital tin id here in egov",
    "category": "PH"
}

Notes & Usage Tips
Category Codes: Use the appropriate country or region code for the category field to ensure the AI assistant returns responses relevant to the correct eGov service jurisdiction. "PH" targets Philippine eGov services.

Prompt Quality: More specific and clearly worded prompts tend to yield more accurate and helpful responses from the AI assistant.

Token Scope: Make sure {{hackathon_token}} is a valid hackathon-issued token. Tokens may have expiry or scope restrictions — regenerate via the Generate Access Token request if needed.

Base URL: The {{base}} variable should point to the correct API environment (Local, Staging, or Production) as configured in your active Postman environment.

Authorization
Bearer token
Authorization: Bearer {{hackathon_token}}
Body · raw
Request body
{
  "prompt": "how can i get my digital tin id here in egov",
  "category": "PH"
}
Example request
cURL
curl --request POST \
  --url '{{base}}/api/v1/egov/integration/ai_assistant/generate' \
  --header 'Authorization: Bearer {{hackathon_token}}' \
  --header 'Content-Type: application/json' \
  --data '{
    "prompt": "how can i get my digital tin id here in egov",
    "category": "PH"
}'
Example responses

200
AI Assistant - Success

401
AI Assistant - Error
Response body · 200 OK
{
  "data": "To obtain your digital Taxpayer Identification Number (TIN) ID through the eGovPH app, you must first ensure you have a Digital TIN ID registered in the Bureau of Internal Revenue's (BIR) Online Registration and Update System (ORUS). The eGovPH app provides access to this digital ID, which became available starting April 24, 2026.\n\nHere are the steps to access your Digital TIN ID via the eGovPH app:\n1.  **Download the eGovPH App**: Install the eGovPH mobile application from the official Google Play Store or Apple App Store.\n2.  **Register and Verify Account**: Create an account using your personal details. You will undergo identity verification, which includes facial recognition, to ensure your information is accurate.\n3.  **Log In**: Access your account using your registered email or mobile number, a one-time password (OTP), and your 6-digit Mobile Personal Identification Number (MPIN).\n4.  **Access Mobile ID Wallet**: Once logged in, tap the \"Digital ID\" icon located in the bottom menu.\n5.  **Select BIR Digital TIN ID**: Choose the BIR Digital TIN ID from the list of available IDs.\n\nFor your Digital TIN ID to appear in the eGovPH app, your profile details in the app must precisely match your BIR records, and you must already have a Digital TIN ID registered in the BIR's Online Registration and Update System (ORUS).\n\nIf you do not yet have a Digital TIN ID through ORUS, you will need to apply for it first. The process generally involves:\n1.  **Log in to ORUS**: Visit the ORUS website (orus.bir.gov.ph) and log in to your account.\n2.  **View Digital TIN ID**: Click on the \"View your Digital TIN ID\" button under the \"Get your Digital TIN ID\" menu.",
  "session_id": "b67017a4-da57-40ab-96c9-ca0ccb530ec7"
}


Speech Maker
Documentation
Test
POST
{{base}}/api/v1/egov/integration/speech_maker/generate
Speech Maker
Generates a speech based on a given prompt and category. This endpoint leverages AI to produce a well-structured, contextually relevant speech tailored to the specified topic and locale/category.

Endpoint
POST {{base}}/api/v1/egov/integration/speech_maker/generate

Request Body
The request body must be sent as raw JSON.

Parameter	Type	Required	Description
prompt	string	✅ Yes	The topic or instruction describing what the speech should be about.
category	string	✅ Yes	The category or locale context for the speech (e.g., "PH" for Philippines).
Example Request Body
{
  "prompt": "Give me a speech about current trends in PH",
  "category": "PH"
}

Notes
The {{base}} variable should be set in your active environment and must point to the appropriate API base URL (e.g., staging or production).

The category field helps the AI tailor the speech to a specific regional or thematic context. Use standard country/region codes or relevant category identifiers as supported by the API.

Ensure a valid access token is included in the request if authentication is required (refer to the Generate Access Token request).

The response will contain the AI-generated speech content based on the provided prompt and category.

Authorization
Bearer token
Authorization: Bearer {{hackathon_token}}
Body · raw
Request body
{
  "prompt": "Give me a speech about current trends in PH",
  "category": "PH"
}
Example request
cURL
curl --request POST \
  --url '{{base}}/api/v1/egov/integration/speech_maker/generate' \
  --header 'Authorization: Bearer {{hackathon_token}}' \
  --header 'Content-Type: application/json' \
  --data '{
    "prompt": "Give me a speech about current trends in PH",
    "category": "PH"
}'
Example responses

200
Speech Maker - Success

401
Speech Maker - Error
Response body · 200 OK
{
  "data": "Magandang araw po sa inyong lahat! Isang karangalan po ang tumayo sa inyong harapan ngayong araw upang talakayin ang mga kasalukuyang takbo at pagbabago sa ating minamahal na Pilipinas. Ang ating bansa ay patuloy na umuunlad at humaharap sa iba't ibang hamon, na humuhubog sa ating kinabukasan.\n\nSa larangan ng ekonomiya, ipinagmamalaki nating sabihin na ang Pilipinas ay nananatiling isa sa mga may pinakamabilis na paglago sa Timog-Silangang Asya. Ang ating ekonomiya ay lumago ng 5.6 porsyento noong 2024, pangunahin dahil sa matatag na pagkonsumo ng mga sambahayan at pamumuhunan ng publiko at pribadong sektor. Inaasahan ang patuloy na matatag na paglago sa 2025 at 2026, na may forecast na 6.0% at 6.1% ayon sa Asian Development Bank. Ang mababang antas ng kawalan ng trabaho, na nasa 3.8 porsyento noong 2024, at ang paglikha ng 2.6 milyong trabaho sa parehong taon ay nagpapakita ng isang matatag na labor market. Malaki rin ang ambag ng mga remittances mula sa ating mga Overseas Filipino Workers (OFW), na umabot sa record-breaking na US$38.3 bilyon noong 2024. Patungo tayo sa pagiging isang upper-middle-income na bansa sa 2027, at may layuning maging isa sa nangungunang 20 ekonomiya sa mundo pagsapit ng 2050. Gayunpaman, nananatili ang mga hamon tulad ng implasyon, na bagama't bumaba noong 2024, ay nangangailangan pa rin ng maingat na pagsubaybay.\n\nSa teknolohiya, nasa gitna tayo ng isang digital revolution. Malaki ang pagtutok ng pamahalaan sa digitalisasyon ng mga serbisyo publiko at imprastraktura. Ang Artificial Intelligence (AI) ay isa sa mga pangunahing trend, na inaasahang mag-aambag ng hanggang ₱1.3 bilyon sa ekonomiya ng Pilipinas sa 2025, at nagbabago sa iba't ibang industriya tulad ng healthcare at finance. Ang Fintech at digital banking ay lumalago rin, kung saan halos 60 porsyento ng retail payments noong 2024 ay digital na. Mahalaga rin ang pagpapalawak ng 5G connectivity upang suportahan ang mga smart cities at mapalakas ang ating ekonomiya.\n\nHindi rin natin maaaring balewalain ang mga hamon sa kapaligiran. Ang Pilipinas ay itinuturing na isa sa mga bansang pinaka-vulnerable sa epekto ng climate change, na nangunguna sa World Risk Index noong 2024. Nahaharap tayo sa matinding isyu tulad ng air pollution, plastic pollution, marine pollution, pagtaas ng sea level, deforestation, at matinding lagay ng panahon tulad ng malalakas na bagyo at pagbaha. Mahalaga ang ating kolektibong pagkilos upang tugunan ang mga isyung ito at isulong ang mga green technologies at renewable energy.\n\nSa pulitika at lipunan, mayroon tayong isang masiglang political landscape, ngunit mayroon ding mga hamon tulad ng political dynasties, disinformation campaigns, at katiwalian. Kapansin-pansin ang lumalalim na alitan sa pagitan ni Pangulong Marcos Jr. at Bise Presidente Sara Duterte, na nagdulot ng tensyon sa pamamahala. Patuloy din ang pagkabahala sa human rights, partikular ang extrajudicial killings at \"red-tagging\" ng mga aktibista. Nakatakda ang mid-term elections sa Mayo 2025, at mahalaga ang ating pagtutok sa integridad ng halalan.\n\nSa kabuuan, ang Pilipinas ay nasa isang dinamikong yugto ng pagbabago at pag-unlad. Bagama't may mga hamon, ang ating pagiging matatag at ang patuloy na paghahanap ng mga solusyon ay nagbibigay sa atin ng pag-asa para sa isang mas maunlad at mas ligtas na kinabukasan. Sama-sama nating harapin ang mga takbong ito at bumuo ng isang mas magandang Pilipinas para sa lahat.\n\nMaraming salamat po.",
  "session_id": "d6b5c2be-11ff-41f1-ac92-fdba3bcc75ca"
}


Tourism
Documentation
Test
POST
{{base}}/api/v1/egov/integration/tourism/generate
Tourism Content Generator
Generates AI-powered tourism and travel content based on a user-provided prompt and a destination category. The endpoint returns a detailed, narrative-style response — such as a multi-day travel itinerary, cultural insights, and activity recommendations — along with a session ID for tracking the conversation.

Authentication
This request requires a Bearer token. Set the hackathon_token environment variable to your issued hackathon access token before sending.

Request Body
Parameter	Type	Required	Description	Example
prompt	string	✅ Yes	A natural language instruction describing the tourism content to generate.	"Provide travel itinerary for Boracay"
category	string	✅ Yes	A country or region code to scope the response to a specific destination.	"PH" (Philippines)
Example Request Body:

{
    "prompt": "Provide travel itinerary for Boracay",
    "category": "PH"
}

Response
A successful request returns HTTP 200 OK with a JSON body containing:

Field	Type	Description
data	string	The AI-generated tourism content (e.g., itinerary, cultural background, activity suggestions).
session_id	string	A UUID identifying the session, useful for follow-up or conversation tracking.
Example Response:

{
    "data": "Boracay Island, located in Aklan province in Western Visayas, is renowned globally for its pristine white sand beaches...\n\n**Day 1: Arrival and White Beach Exploration**\n...",
    "session_id": "525d4e90-245c-4415-91a3-9cc1f1dd4497"
}

The data field supports Markdown-formatted content, including bold headings and structured day-by-day itineraries.

Authorization
Bearer token
Authorization: Bearer {{hackathon_token}}
Body · raw
Request body
{
  "prompt": "Provide travel itinerary for Boracay",
  "category": "PH"
}
Example request
cURL
curl --request POST \
  --url '{{base}}/api/v1/egov/integration/tourism/generate' \
  --header 'Authorization: Bearer {{hackathon_token}}' \
  --header 'Content-Type: application/json' \
  --data '{
    "prompt": "Provide travel itinerary for Boracay",
    "category": "PH"
}'
Example responses

200
Tourism - Success

401
Tourism - Error
Response body · 200 OK
{
  "data": "Boracay Island, located in Aklan province in Western Visayas, is renowned globally for its pristine white sand beaches, particularly the famous White Beach. It is a premier tourist destination in the Philippines, celebrated for its natural beauty and vibrant atmosphere.\n\n**Boracay Itinerary Suggestion:**\n\n**Day 1: Arrival and White Beach Exploration**\nUpon arrival at Caticlan (Godofredo P. Ramos) Airport, take a short land transfer to Caticlan Jetty Port, followed by a 15-minute boat ride to Boracay Island. Check into your accommodation. Spend your afternoon strolling along the iconic White Beach, known for its powdery soft sand and clear waters. Enjoy the breathtaking sunset views from Station 1, 2, or 3. For dinner, explore the diverse culinary offerings along the beachfront.\n\n**Day 2: Island Hopping and Water Activities**\nEmbark on an island hopping tour. This typically includes visits to Puka Beach (Yapak Beach), known for its unique puka shells and quieter ambiance, and snorkeling spots like Coral Garden or Magic Island. You can also try cliff diving if adventurous. Lunch is often served picnic-style on one of the islands. In the late afternoon, explore D'Mall, a bustling commercial area with shops, restaurants, and souvenir stalls.\n\n**Day 3: Adventure and Relaxation**\nDedicate this day to more water sports or relaxation. Options include parasailing for aerial views of the island, paddleboarding or kayaking in the calm waters, or even scuba diving for certified divers to explore Boracay's underwater ecosystems. Alternatively, indulge in a relaxing massage by the beach or simply unwind by your resort's pool. Enjoy a farewell dinner at a beachfront restaurant.\n\n**Day 4: Departure**\nEnjoy a final breakfast on the island. Depending on your flight schedule, you might have time for some last-minute souvenir shopping. Head back to Caticlan Jetty Port for your transfer to Caticlan Airport.\n\nBoracay's culture is largely influenced by its tourism, creating a melting pot of local and international flavors. Historically, it transformed from a quiet fishing village into a world-class resort island, undergoing significant rehabilitation efforts to preserve its natural environment.\n\nThis itinerary offers a balanced experience of Boracay's natural beauty, adventure, and relaxation. Remember to practice responsible tourism to help preserve this beautiful island.",
  "session_id": "525d4e90-245c-4415-91a3-9cc1f1dd4497"
}


Laws & Regulations
Documentation
Test
POST
{{base}}/api/v1/egov/integration/laws_and_regulations/generate
Generates an AI-powered response related to laws and regulations based on a given prompt and category.

This endpoint is part of the eGov Hackathon 2026 collection and is intended for querying legal and regulatory information using a natural language prompt. The response is generated by an underlying ML model tailored to government regulations.

Authentication
This request requires a Bearer Token. Use the {{hackathon_token}} environment variable to authenticate.

Request Body
The request body must be sent as JSON (application/json).

Field	Type	Required	Description
prompt	string	Yes	A natural language question or instruction related to laws and regulations.
category	string	Yes	The jurisdiction or category code for the laws to query (e.g., PH for the Philippines).
Example Request Body
{
  "prompt": "Can you explain your purpose?",
  "category": "PH"
}
Notes
The category field accepts jurisdiction codes. PH refers to the Philippines.
Ensure the {{base}} and {{hackathon_token}} environment variables are set in your active environment before sending the request.
Authorization
Bearer token
Authorization: Bearer {{hackathon_token}}
Body · raw
Request body
{
  "prompt": "Can you explain your purpose?",
  "category": "PH"
}
Example request
cURL
curl --request POST \
  --url '{{base}}/api/v1/egov/integration/laws_and_regulations/generate' \
  --header 'Authorization: Bearer {{hackathon_token}}' \
  --header 'Content-Type: application/json' \
  --data '{
    "prompt": "Can you explain your purpose?",
    "category": "PH"
}'
Example responses

200
Laws & Regulations - Success

401
Laws & Regulations - Error
Response body · 200 OK
{
  "data": "Ako ay isang eGovPH AI Assistant na nilikha upang tulungan ang mga mamamayang Pilipino. Ang aking pangunahing layunin ay magbigay ng tumpak na impormasyon, lalo na tungkol sa mga batas at regulasyon sa Pilipinas.\n\nMay kakayahan akong tumugon sa iba't ibang wika, kabilang ang Filipino, English, at mga lokal na wika tulad ng Ilocano, Cebuano/Bisaya, Hiligaynon/Ilonggo, Waray, Kapampangan, Pangasinan, at Bikolano.\n\nKung ang iyong katanungan ay hindi nauugnay sa mga legal na usapin, ipapaalam ko sa iyo na walang kaugnay na batas para sa paksa.",
  "session_id": "6220bc87-0ba9-4fd9-9fda-d5c44b31a061"
}


Translator
Documentation
Test
POST
{{base}}/api/v1/egov/integration/translator/generate
Translator
Overview
Translates a given text prompt from one language to another using the eGov Hackathon translation service. The endpoint accepts a source language, a target language, and the text to be translated, then returns the translated output.

Authentication
This endpoint requires Bearer Token authentication.

Type	Token Variable
Bearer	{{hackathon_token}}
Ensure {{hackathon_token}} is set in your active environment before sending the request.

Request Body
The request body must be sent as JSON (application/json).

Parameter	Type	Required	Description
prompt	string	✅ Yes	The text content to be translated.
source_lang	string	✅ Yes	The language code of the input text (e.g., "en" for English).
target_lang	string	✅ Yes	The language code of the desired output language (e.g., "fil" for Filipino).
Sample Request Body
{
  "prompt": "How should the education system adapt to prepare future generations to thrive in a world when human AI collaboration is a norm?",
  "source_lang": "en",
  "target_lang": "fil"
}
Notes
Language codes follow the ISO 639-1 standard (e.g., en, fil, es, fr, ja).
The prompt field supports multi-sentence and paragraph-length text inputs.
Make sure the {{base}} environment variable is configured to point to the correct API base URL for your target environment (Local, Staging, or Production).
The {{hackathon_token}} must be a valid, non-expired token scoped for hackathon endpoints.
Authorization
Bearer token
Authorization: Bearer {{hackathon_token}}
Body · raw
Request body
{
  "prompt": "How should the education system adapt to prepare future generations to thrive in a world when human AI collaboration is a norm?",
  "source_lang": "en",
  "target_lang": "fil"
}
Example request
cURL
curl --request POST \
  --url '{{base}}/api/v1/egov/integration/translator/generate' \
  --header 'Authorization: Bearer {{hackathon_token}}' \
  --header 'Content-Type: application/json' \
  --data '{
    "prompt": "How should the education system adapt to prepare future generations to thrive in a world when human AI collaboration is a norm?",
    "source_lang": "en",
    "target_lang": "fil"
}'
Example responses

200
Translator - Success

401
Translator - Error
Response body · 200 OK
{
  "original_prompt": "How should the education system adapt to prepare future generations to thrive in a world when human AI collaboration is a norm?",
  "source_lang": "en",
  "target_lang": "fil",
  "translate_from": {
    "code": "en",
    "label": "English"
  },
  "translated_prompt": "Paano dapat umangkop ang sistema ng edukasyon upang ihanda ang mga susunod na henerasyon upang umunlad sa isang mundo kung saan ang pakikipagtulungan ng tao at AI ay isang pamantayan?",
  "transliterated_prompt": "Paano dapat umangkop ang sistema ng edukasyon upang ihanda ang mga susunod na henerasyon upang umunlad sa isang mundo kung saan ang pakikipagtulungan ng tao at AI ay isang pamantayan?"
}


Document Extractor
Documentation
Test
POST
{{base}}/api/v1/egov/integration/document_extractor/generate
Document Extractor
Extracts structured information from an uploaded document image or file using AI-powered OCR and document analysis.

Endpoint
POST {{base}}/api/v1/egov/integration/document_extractor/generate

Request Body
This endpoint accepts a multipart/form-data request with the following field:

Field	Type	Required	Description
file	File	Yes	The document file to be processed (e.g., image of an ID, license, or any government document)
Description
This endpoint accepts a document file (such as a photo of a government-issued ID, driver’s license, or similar document) and uses machine learning to extract and return structured data from it. Useful for automating data entry and document verification workflows in eGov applications.

Notes
Supported file types typically include common image formats (JPEG, PNG) and PDF.

Ensure the {{hackathon_token}} environment variable is set with a valid authentication token before sending the request.

The {{base}} variable should point to the appropriate API base URL for your environment.

Authorization
Bearer token
Authorization: Bearer {{hackathon_token}}
Example request
cURL
curl --request POST \
  --url '{{base}}/api/v1/egov/integration/document_extractor/generate' \
  --header 'Authorization: Bearer {{hackathon_token}}'
Example responses

200
Document Extractor - Success

401
Document Extractor - Error
Response body · 200 OK
{
  "data": "Here's the information extracted from the image:<br><br><b>Document Type:</b> Philippine Driver's License<br>\n<b>Issuing Authority:</b> REPUBLIC OF THE PHILIPPINES<br>\n<b>Department:</b> DEPARTMENT OF TRANSPORTATION<br>\n<b>Office:</b> LAND TRANSPORTATION OFFICE<br>\n<b>License Type:</b> NON-PROFESSIONAL DRIVER'S LICENSE<br>\n<b>Last Name, First Name, Middle Name:</b> DELA CRUZ, JUAN PEDRO GARCIA<br>\n<b>Nationality:</b> PHL<br>\n<b>Sex:</b> M<br>\n<b>Date of Birth:</b> 1987/10/04<br>\n<b>Address:</b> UNIT/HOUSE NO. BUILDING, STREET NAME, BARANGAY, CITY/MUNICIPALITY<br>\n<b>Weight (kg):</b> 70<br>\n<b>Height (m):</b> 1.55<br>\n<b>License Issue Date:</b> 2017/11/2<br>\n<b>License No.:</b> N03-12-123456<br>\n<b>Signature of Licensee:</b> DELA CRUZ, JUAN PEDRO GARCIA<br>\n<b>Expiration Date:</b> 2022/10/04<br>\n<b>Agency Code:</b> N32<br>\n<b>Blood Type:</b> O+<br>\n<b>Eyes Color:</b> BLACK<br>\n<b>Restrictions:</b> 1,2<br>\n<b>Conditions:</b> NONE<br>\n<b>Assistant Secretary:</b> EDGAR C GALVANTE<br>"
}


Token Credits
Documentation
Test
GET
{{base}}/api/v1/egov/integration/credits
Token Credits
Retrieves the current token credit balance associated with the authenticated hackathon participant or team.

This endpoint is useful for monitoring how many API credits remain for use during the hackathon, allowing participants to manage their usage and avoid hitting limits.

Request
Method: GET
URL: {{base}}/api/v1/egov/integration/credits

Authentication
This request uses Bearer Token authentication.

Parameter	Value
Token	{{hackathon_token}}
Ensure the hackathon_token environment variable is set with a valid token before sending this request.

Response
Returns the token credit information for the authenticated user. A successful response will include the remaining credit balance and any relevant usage details.

Notes
Make sure the base environment variable is configured to point to the correct API environment (e.g., Local, Staging, or Production).

Token credits may be consumed by other endpoints in the hackathon API. Use this endpoint to check your balance before making resource-intensive calls.

Authorization
Bearer token
Authorization: Bearer {{hackathon_token}}
Example request
cURL
curl --request GET \
  --url '{{base}}/api/v1/egov/integration/credits' \
  --header 'Authorization: Bearer {{hackathon_token}}'
Example responses

200
Token Credits - Success

401
Token Credits - Error
Response body · 200 OK
{
  "credits_total": 200,
  "credits_used": 5,
  "credits_remaining": 195,
  "expires_at": "2026-07-10T23:33:34.000+08:00"
}


Report Type List
Documentation
Test
GET
{{base}}/api/integration/datasets/report_types
Report Type List
Retrieves a list of all available report types from the eReport integration datasets. This endpoint is used to fetch the supported report type definitions that can be referenced when working with integration datasets.

Method & URL
GET {{base}}/api/integration/datasets/report_types
Authentication
This request uses Bearer Token authentication. The token is sourced from the {{integration_token}} environment variable.

Type	Variable
Bearer Token	{{integration_token}}
Parameters
This endpoint does not require any query parameters, path parameters, or request headers.

Variable References
Variable	Description
{{base}}	The base URL of the eReport API (e.g., https://api.example.com)
{{integration_token}}	Bearer token used for authenticating integration API requests
Response Examples
✅ Report Type List - Success
A successful request returns an HTTP 200 OK response with a list of report type objects.

❌ Report Type List - Error
An error response is returned when authentication fails, the token is invalid or expired, or the server encounters an issue processing the request. Common error status codes include 401 Unauthorized and 500 Internal Server Error.

Authorization
Bearer token
Authorization: Bearer {{integration_token}}
Example request
cURL
curl --request GET \
  --url '{{base}}/api/integration/datasets/report_types' \
  --header 'Authorization: Bearer {{integration_token}}'
Example responses

200
Report Type List - Success

401
Report Type List - Error
Response body · 200 OK
{
  "jsonapi": {
    "version": "1.0"
  },
  "meta": {
    "pagination": {
      "total": 9,
      "per_page": 25,
      "current_page": 1,
      "total_pages": 1
    }
  },
  "data": [
    {
      "type": "report_types",
      "id": "0ef6d51a-75be-4ff5-9259-e7f080504f48",
      "attributes": {
        "code": "crime",
        "name": "Crime",
        "img_url": null,
        "icon_url": null,
        "banner_url": null,
        "card_url": null,
        "description": null,
        "agency_name": null,
        "hotline": null,
        "sequence": 1,
        "terms_url": null,
        "privacy_url": null,
        "settings_url": null,
        "terms_content": null,
        "privacy_content": null,
        "meta": {},
        "is_visible": true,
        "is_active": true,
        "created_at": "Nov 04, 2025 06:28:54 PM",
        "updated_at": null
      }
    },
    {
      "type": "report_types",
      "id": "faa2eb76-db67-4c17-9bc6-6c65e87a0ea1",
      "attributes": {
        "code": "red_tape",
        "name": "Red Tape",
        "img_url": null,
        "icon_url": null,
        "banner_url": null,
        "card_url": null,
        "description": null,
        "agency_name": null,
        "hotline": null,
        "sequence": 2,
        "terms_url": null,
        "privacy_url": null,
        "settings_url": null,
        "terms_content": null,
        "privacy_content": null,
        "meta": {},
        "is_visible": true,
        "is_active": true,
        "created_at": "Nov 04, 2025 06:28:54 PM",
        "updated_at": null
      }
    },
    {
      "type": "report_types",
      "id": "488172b8-9ede-4aa7-bcbb-f8f9b3777b02",
      "attributes": {
        "code": "scam",
        "name": "Scam",
        "img_url": null,
        "icon_url": null,
        "banner_url": null,
        "card_url": null,
        "description": null,
        "agency_name": null,
        "hotline": null,
        "sequence": 3,
        "terms_url": null,
        "privacy_url": null,
        "settings_url": null,
        "terms_content": null,
        "privacy_content": null,
        "meta": {},
        "is_visible": true,
        "is_active": true,
        "created_at": "Nov 04, 2025 06:28:54 PM",
        "updated_at": null
      }
    },
    {
      "type": "report_types",
      "id": "2c59c356-c866-4578-b004-ef3a89a096e5",
      "attributes": {
        "code": "child_abuse",
        "name": "Child Abuse",
        "img_url": null,
        "icon_url": null,
        "banner_url": null,
        "card_url": null,
        "description": null,
        "agency_name": null,
        "hotline": null,
        "sequence": 4,
        "terms_url": null,
        "privacy_url": null,
        "settings_url": null,
        "terms_content": null,
        "privacy_content": null,
        "meta": {},
        "is_visible": true,
        "is_active": true,
        "created_at": "Nov 04, 2025 06:28:54 PM",
        "updated_at": null
      }
    },
    {
      "type": "report_types",
      "id": "609f649c-baa4-4d7c-af5c-a7ef9fdc1ba4",
      "attributes": {
        "code": "women_abuse",
        "name": "Women Abuse",
        "img_url": null,
        "icon_url": null,
        "banner_url": null,
        "card_url": null,
        "description": null,
        "agency_name": null,
        "hotline": null,
        "sequence": 5,
        "terms_url": null,
        "privacy_url": null,
        "settings_url": null,
        "terms_content": null,
        "privacy_content": null,
        "meta": {},
        "is_visible": true,
        "is_active": true,
        "created_at": "Nov 04, 2025 06:28:54 PM",
        "updated_at": null
      }
    },
    {
      "type": "report_types",
      "id": "a3b6104d-1c41-4af8-b898-a05d0fe88226",
      "attributes": {
        "code": "overpricing",
        "name": "Overpricing",
        "img_url": null,
        "icon_url": null,
        "banner_url": null,
        "card_url": null,
        "description": null,
        "agency_name": null,
        "hotline": null,
        "sequence": 6,
        "terms_url": null,
        "privacy_url": null,
        "settings_url": null,
        "terms_content": null,
        "privacy_content": null,
        "meta": {},
        "is_visible": true,
        "is_active": true,
        "created_at": "Nov 04, 2025 06:28:54 PM",
        "updated_at": null
      }
    },
    {
      "type": "report_types",
      "id": "8b749070-1a87-4d87-b998-08b6faace7f0",
      "attributes": {
        "code": "fire",
        "name": "Fire",
        "img_url": null,
        "icon_url": null,
        "banner_url": null,
        "card_url": null,
        "description": null,
        "agency_name": null,
        "hotline": null,
        "sequence": 7,
        "terms_url": null,
        "privacy_url": null,
        "settings_url": null,
        "terms_content": null,
        "privacy_content": null,
        "meta": {},
        "is_visible": true,
        "is_active": true,
        "created_at": "Nov 04, 2025 06:28:54 PM",
        "updated_at": null
      }
    },
    {
      "type": "report_types",
      "id": "f4f149c3-b089-48f6-a4a1-78c86ed52dfc",
      "attributes": {
        "code": "accident",
        "name": "Accident",
        "img_url": null,
        "icon_url": null,
        "banner_url": null,
        "card_url": null,
        "description": null,
        "agency_name": null,
        "hotline": null,
        "sequence": 8,
        "terms_url": null,
        "privacy_url": null,
        "settings_url": null,
        "terms_content": null,
        "privacy_content": null,
        "meta": {},
        "is_visible": true,
        "is_active": true,
        "created_at": "Nov 04, 2025 06:28:54 PM",
        "updated_at": null
      }
    },
    {
      "type": "report_types",
      "id": "c46aaf5c-4a29-41f7-95e1-3bf852dbfbc5",
      "attributes": {
        "code": "gas_station_concerns",
        "name": "Gas Station Concerns",
        "img_url": null,
        "icon_url": null,
        "banner_url": null,
        "card_url": null,
        "description": null,
        "agency_name": null,
        "hotline": null,
        "sequence": 9,
        "terms_url": null,
        "privacy_url": null,
        "settings_url": null,
        "terms_content": null,
        "privacy_content": null,
        "meta": {},
        "is_visible": true,
        "is_active": true,
        "created_at": "Mar 08, 2026 06:32:15 PM",
        "updated_at": null
      }
    }
  ]
}


Region List
Documentation
Test
GET
{{base}}/api/integration/datasets/regions
Region List
Retrieves a list of available regions from the eReport dataset. This endpoint is intended for integration use and returns region data that can be used to populate dropdowns, filter reports, or map region identifiers across the system.

Endpoint
Property	Value
Method	GET
URL	{{base}}/api/integration/datasets/regions
Authentication
This endpoint requires Bearer Token authentication.

Property	Value
Type	Bearer Token
Token	{{integration_token}}
Ensure the {{integration_token}} variable is set in your active environment before sending the request.

Request
No request body, query parameters, or additional headers are required.

Responses
✅ Success
Returns a 200 OK response with a list of region objects. Each object typically contains region identifiers and display names usable for filtering or mapping within the eReport system.

❌ Error
Returns an error response (e.g., 401 Unauthorized, 403 Forbidden, or 500 Internal Server Error) when authentication fails, the token is missing or expired, or an unexpected server error occurs. Ensure {{integration_token}} is valid and has the appropriate permissions.

Authorization
Bearer token
Authorization: Bearer {{integration_token}}
Example request
cURL
curl --request GET \
  --url '{{base}}/api/integration/datasets/regions' \
  --header 'Authorization: Bearer {{integration_token}}'
Example responses

200
Region List - Success

401
Region List - Error
Response body · 200 OK
{
  "jsonapi": {
    "version": "1.0"
  },
  "data": [
    {
      "type": "regions",
      "id": "010000000",
      "attributes": {
        "name": "REGION I (ILOCOS REGION)"
      }
    },
    {
      "type": "regions",
      "id": "020000000",
      "attributes": {
        "name": "REGION II (CAGAYAN VALLEY)"
      }
    },
    {
      "type": "regions",
      "id": "030000000",
      "attributes": {
        "name": "REGION III (CENTRAL LUZON)"
      }
    },
    {
      "type": "regions",
      "id": "040000000",
      "attributes": {
        "name": "REGION IV-A (CALABARZON)"
      }
    },
    {
      "type": "regions",
      "id": "050000000",
      "attributes": {
        "name": "REGION V (BICOL REGION)"
      }
    },
    {
      "type": "regions",
      "id": "060000000",
      "attributes": {
        "name": "REGION VI (WESTERN VISAYAS)"
      }
    },
    {
      "type": "regions",
      "id": "070000000",
      "attributes": {
        "name": "REGION VII (CENTRAL VISAYAS)"
      }
    },
    {
      "type": "regions",
      "id": "080000000",
      "attributes": {
        "name": "REGION VIII (EASTERN VISAYAS)"
      }
    },
    {
      "type": "regions",
      "id": "090000000",
      "attributes": {
        "name": "REGION IX (ZAMBOANGA PENINSULA)"
      }
    },
    {
      "type": "regions",
      "id": "100000000",
      "attributes": {
        "name": "REGION X (NORTHERN MINDANAO)"
      }
    },
    {
      "type": "regions",
      "id": "110000000",
      "attributes": {
        "name": "REGION XI (DAVAO REGION)"
      }
    },
    {
      "type": "regions",
      "id": "120000000",
      "attributes": {
        "name": "REGION XII (SOCCSKSARGEN)"
      }
    },
    {
      "type": "regions",
      "id": "130000000",
      "attributes": {
        "name": "NATIONAL CAPITAL REGION (NCR)"
      }
    },
    {
      "type": "regions",
      "id": "140000000",
      "attributes": {
        "name": "CORDILLERA ADMINISTRATIVE REGION (CAR)"
      }
    },
    {
      "type": "regions",
      "id": "150000000",
      "attributes": {
        "name": "AUTONOMOUS REGION IN MUSLIM MINDANAO (ARMM)"
      }
    },
    {
      "type": "regions",
      "id": "160000000",
      "attributes": {
        "name": "REGION XIII (Caraga)"
      }
    },
    {
      "type": "regions",
      "id": "170000000",
      "attributes": {
        "name": "MIMAROPA REGION"
      }
    },
    {
      "type": "regions",
      "id": "180000000",
      "attributes": {
        "name": "NEGROS ISLAND REGION (NIR)"
      }
    }
  ]
}



Province List by Params
Documentation
Test
GET
{{base}}/api/integration/datasets/provinces?region_code=040000000
Province List by Params
Retrieves a list of provinces filtered by a specified region code. This endpoint is useful for populating province dropdowns or validating province data scoped to a particular region.

Query Parameters
Parameter	Type	Required	Description
region_code	string	Required	The region code used to filter the list of provinces. Example: 040000000
Authentication
This endpoint requires authentication via the {{integration_token}} variable, which should be set in your active environment. Ensure the token is valid and has the appropriate permissions before making a request.

Examples
The following saved examples are available for reference:

Province List by Params - Success — Demonstrates a successful response containing the list of provinces for the given region code.
Province List by Params - Error — Demonstrates an error response, such as when an invalid or missing region code is provided.
Authorization
Bearer token
Authorization: Bearer {{integration_token}}
Query parameters
Key	Value
region_code	040000000
Example request
cURL
curl --request GET \
  --url '{{base}}/api/integration/datasets/provinces?region_code=040000000' \
  --header 'Authorization: Bearer {{integration_token}}'
Example responses

200
Province List by Params - Success

401
Province List by Params - Error
Response body · 200 OK
{
  "jsonapi": {
    "version": "1.0"
  },
  "data": [
    {
      "type": "provinces",
      "id": "041000000",
      "attributes": {
        "region_code": "040000000",
        "name": "BATANGAS",
        "district": null
      }
    },
    {
      "type": "provinces",
      "id": "042100000",
      "attributes": {
        "region_code": "040000000",
        "name": "CAVITE",
        "district": null
      }
    },
    {
      "type": "provinces",
      "id": "043400000",
      "attributes": {
        "region_code": "040000000",
        "name": "LAGUNA",
        "district": null
      }
    },
    {
      "type": "provinces",
      "id": "045600000",
      "attributes": {
        "region_code": "040000000",
        "name": "QUEZON",
        "district": null
      }
    },
    {
      "type": "provinces",
      "id": "045800000",
      "attributes": {
        "region_code": "040000000",
        "name": "RIZAL",
        "district": null
      }
    }
  ]
}


Generate Token
Documentation
Test
POST
{{base}}/api/integration/token
Generate Token
Generates an integration access token used to authenticate subsequent API requests.

Request
Method: POST
URL: {{base}}/api/integration/token

Body (raw JSON)
{
  "access_code": "{{access_code}}"
}
Parameter	Type	Required	Description
access_code	string	Yes	A pre-issued access code that identifies and authorizes the integration. Set the access_code variable in your active environment before sending this request.
Response
On success, the API returns an access_token that must be included in subsequent authenticated requests.

{
  "access_token": "<token>"
}
Automation
The included test script automatically captures the access_token from the response and saves it to the integration_token environment variable, so it is immediately available for use in downstream requests without any manual steps.

Examples
Generate Token - Success — Successful token generation with a valid access_code.
Generate Token - Error — Error response when the access_code is invalid or missing.
Body · raw
Request body
{
  "access_code": "{{access_code}}"
}
Example request
cURL
curl --request POST \
  --url '{{base}}/api/integration/token' \
  --header 'Content-Type: application/json' \
  --data '{
    "access_code": "{{access_code}}"
}'
Example responses

200
Generate Token - Success

401
Generate Token - Error
Response body · 200 OK
{
  "access_token": "00000000-0000-0000-0000-000000000000",
  "expires_at": "2026-07-19T23:08:06.672+08:00"
}

Submit Complaint
Documentation
Test
POST
{{base}}/api/integration/submit_complaint
Submits a new complaint report to the eReport system. This endpoint accepts complainant details, report classification, and optional evidence attachments along with the geographic location of the incident.

Authorization
Requires a valid integration token passed via the Authorization header (Bearer token using the {{integration_token}} variable).

Request Body
Field	Type	Required	Description
mobile	string	Yes	Mobile number of the complainant (e.g. 639XXXXXXXXX).
first_name	string	Yes	First name of the complainant.
last_name	string	Yes	Last name of the complainant.
gender	string	Yes	Gender of the complainant (e.g. Male, Female).
complainant_email	string	Yes	Email address of the complainant.
report_type	string	Yes	Type/category of the report (e.g. crime).
subject	string	Yes	Brief subject or title of the complaint.
message	string	Yes	Detailed description of the complaint.
evidences	array of strings	No	List of image URLs to attach as evidence.
region_code	string	Yes	PSA region code of the incident location.
province_code	string	Yes	PSA province code of the incident location.
municipality_code	string	Yes	PSA municipality/city code of the incident location.
barangay_code	string	Yes	PSA barangay code of the incident location.
latitude	string	No	Latitude coordinate of the incident location.
longitude	string	No	Longitude coordinate of the incident location.
Example Request Body
{
    "mobile": "639000000000",
    "first_name": "Juan",
    "last_name": "dela Cruz",
    "gender": "Male",
    "complainant_email": "juan@example.com",
    "report_type": "crime",
    "subject": "Theft incident",
    "message": "A theft occurred near the market area.",
    "evidences": [
        "https://example.com/image1.jpg",
        "https://example.com/image2.jpg"
    ],
    "region_code": "040000000",
    "province_code": "042100000",
    "municipality_code": "042111000",
    "barangay_code": "042111011",
    "latitude": "14.60",
    "longitude": "120.98"
}
Responses
Success — The complaint was submitted successfully. Returns a confirmation with the generated report reference.
Error — Returns an error message if required fields are missing or invalid.
Authorization
Bearer token
Authorization: Bearer {{integration_token}}
Headers
Key	Value
Body · raw
Request body
{
  "mobile": "639999999999",
  "first_name": "Juan",
  "last_name": "Dela Cruz",
  "gender": "Male",
  "complainant_email": "juan.delacruz@email.com",
  "report_type": "crime",
  "subject": "Test subject",
  "message": "Test message",
  "evidences": [
    "https://yavuzceliker.github.io/sample-images/image-1021.jpg"
  ],
  "region_code": "040000000",
  "province_code": "042100000",
  "municipality_code": "042111000",
  "barangay_code": "042111011",
  "latitude": "14.60",
  "longitude": "120.98"
}
Example request
cURL
curl --request POST \
  --url '{{base}}/api/integration/submit_complaint' \
  --header 'Authorization: Bearer {{integration_token}}' \
  --header ': ' \
  --header 'Content-Type: application/json' \
  --data '{
    "mobile": "639999999999",
    "first_name": "Juan",
    "last_name": "Dela Cruz",
    "gender": "Male",
    "complainant_email": "juan.delacruz@email.com",
    "report_type": "crime",
    "subject": "Test subject",
    "message": "Test message",
    "evidences": [
        "https://yavuzceliker.github.io/sample-images/image-1021.jpg"
    ],
    "region_code": "040000000",
    "province_code": "042100000",
    "municipality_code": "042111000",
    "barangay_code": "042111011",
    "latitude": "14.60",
    "longitude": "120.98"
}'
Example responses

200
Submit Complaint - Success

401
Submit Complaint - Error
Response body · 200 OK
{
  "code": 200,
  "message": "We received your report. We'll get back to you.",
  "case_number": "PFM-071826-0014"
}


Verify - Request OTP
Documentation
Test
POST
{{base}}/api/integration/verify/request
Initiates an OTP (One-Time Password) verification flow by sending an OTP to the specified email address. This is the first step in the email verification process.

Request Body
Field	Type	Required	Description
email	string	Yes	The email address to which the OTP will be sent.
Example Request Body
{
    "email": "user@example.com"
}
Responses
Success
A successful response indicates that the OTP has been dispatched to the provided email address. The client should prompt the user to enter the OTP they received.

Error
An error response is returned when the request is invalid — for example, if the email address is missing, malformed, or not associated with a valid account.

Notes
The email field supports Postman’s dynamic variable juan.delacruz@example.com for testing purposes.
Authentication via integration_token is required. Ensure the integration_token environment variable is set before sending this request.
The base URL is configured via the {{base}} environment variable.
Authorization
Bearer token
Authorization: Bearer {{integration_token}}
Body · raw
Request body
{
  "email": "juan.delacruz@email.com"
}
Example request
cURL
curl --request POST \
  --url '{{base}}/api/integration/verify/request' \
  --header 'Authorization: Bearer {{integration_token}}' \
  --header 'Content-Type: application/json' \
  --data '{
    "email": "juan.delacruz@email.com"
}'
Example responses

200
Verify - Request OTP - Success

401
Verify - Request OTP - Error
Response body · 200 OK
{
  "code": 200,
  "already_verified": false,
  "message": "A 6-digit verification code has been sent to juan.delacruz@email.com. It expires in 5 minutes."
}
Verify - Request OTP
Documentation
Test
POST
{{base}}/api/integration/verify/request
Initiates an OTP (One-Time Password) verification flow by sending an OTP to the specified email address. This is the first step in the email verification process.

Request Body
Field	Type	Required	Description
email	string	Yes	The email address to which the OTP will be sent.
Example Request Body
{
    "email": "user@example.com"
}
Responses
Success
A successful response indicates that the OTP has been dispatched to the provided email address. The client should prompt the user to enter the OTP they received.

Error
An error response is returned when the request is invalid — for example, if the email address is missing, malformed, or not associated with a valid account.

Notes
The email field supports Postman’s dynamic variable juan.delacruz@example.com for testing purposes.
Authentication via integration_token is required. Ensure the integration_token environment variable is set before sending this request.
The base URL is configured via the {{base}} environment variable.
Authorization
Bearer token
Authorization: Bearer {{integration_token}}
Body · raw
Request body
{
  "email": "juan.delacruz@email.com"
}
Example request
cURL
curl --request POST \
  --url '{{base}}/api/integration/verify/request' \
  --header 'Authorization: Bearer {{integration_token}}' \
  --header 'Content-Type: application/json' \
  --data '{
    "email": "juan.delacruz@email.com"
}'
Example responses

200
Verify - Request OTP - Success

401
Verify - Request OTP - Error
Response body · 200 OK
{
  "code": 200,
  "already_verified": false,
  "message": "A 6-digit verification code has been sent to juan.delacruz@email.com. It expires in 5 minutes."
}

Reports List
Documentation
Test
GET
{{base}}/api/integration/reports
Reports List
Retrieves a paginated list of reports available to the integration. Use this endpoint to browse or search through submitted reports.

Authentication
This endpoint requires the X-EReport-View-Token header to be set with a valid integration report view token. Use the {{integration_report_view_token}} variable to supply this value.

Header	Value	Description
X-EReport-View-Token	{{integration_report_view_token}}	Integration report view token for authentication
Query Parameters
Parameter	Default	Description
q	—	Optional search/filter string to narrow down results
page	1	Page number for pagination
limit	25	Number of reports to return per page
Examples
Reports List - Success — A successful response containing a list of reports.
Reports List - Error — An error response, e.g. when the token is invalid or missing.
Headers
Key	Value
X-EReport-View-Token	{{integration_report_view_token}}
Example request
cURL
curl --request GET \
  --url '{{base}}/api/integration/reports' \
  --header 'X-EReport-View-Token: {{integration_report_view_token}}'
Example responses

200
Reports List - Success

401
Reports List - Error
Response body · 200 OK
{
  "jsonapi": {
    "version": "1.0"
  },
  "meta": {
    "pagination": {
      "total": 1,
      "per_page": 25,
      "current_page": 1,
      "total_pages": 1
    }
  },
  "data": [
    {
      "type": "reports",
      "id": "00000000-0000-0000-0000-000000000000",
      "attributes": {
        "case_number": "PFM-071826-0014",
        "complainant": {
          "first_name": "Erick",
          "last_name": "Mann",
          "fullname": "Erick Mann",
          "phone_number": "639000000000",
          "gender": "Male",
          "email": "juan.delacruz@example.com"
        },
        "report_type": {
          "id": "0ef6d51a-75be-4ff5-9259-e7f080504f48",
          "code": "crime",
          "name": "Crime",
          "img_url": null
        },
        "subject": "consequatur",
        "message": "Quaerat consequatur vel eaque est ea nobis.",
        "evidences": [
          "http://placeimg.com/640/480",
          "http://placeimg.com/640/480"
        ],
        "address": {
          "region": {
            "code": "040000000",
            "name": "REGION IV-A (CALABARZON)"
          },
          "province": {
            "code": "042100000",
            "name": "CAVITE"
          },
          "municipality": {
            "code": "042111000",
            "name": "KAWIT"
          },
          "barangay": {
            "code": "042111011",
            "name": "Toclong"
          },
          "latitude": "14.60",
          "longitude": "120.98",
          "country_code": "PH",
          "country_name": "Philippines"
        },
        "status": "PENDING",
        "formatted_status": "Pending",
        "history": [],
        "created_at": "Jul 18, 2026 11:41:22 PM"
      }
    }
  ]
}


View Report by Case Number
Documentation
Test
GET
{{base}}/api/integration/reports/:case_number
View Report by Case Number
Retrieves the full details of a specific report using its case number. This endpoint is intended for integration use and requires a valid view token for authorization.

Authentication & Authorization
Header	Value	Description
X-EReport-View-Token	{{integration_report_view_token}}	Required. An integration report view token used to authorize access to the report. This token is issued per integration and must be included in every request.
Path Parameters
Parameter	Type	Required	Description
case_number	string	✅ Yes	The unique case number of the report to retrieve.
Request Example
GET {{base}}/api/integration/reports/:case_number
X-EReport-View-Token: {{integration_report_view_token}}
Response Examples
This request includes the following saved response examples for reference:

View Report by Case Number - Success — Illustrates a successful response when the report is found and the requester is authorized.
View Report by Case Number - Error — Illustrates an error response, such as when the report is not found or the token is invalid.
Headers
Key	Value
X-EReport-View-Token	{{integration_report_view_token}}
Path variables
Key	Value
case_number	PFM-071826-0014
Example request
cURL
curl --request GET \
  --url '{{base}}/api/integration/reports/:case_number' \
  --header 'X-EReport-View-Token: {{integration_report_view_token}}'
Example responses

200
View Report by Case Number - Success

401
View Report by Case Number - Error
Response body · 200 OK
{
  "data": {
    "id": "00000000-0000-0000-0000-000000000000",
    "case_number": "PFM-071826-0014",
    "complainant": {
      "first_name": "Erick",
      "last_name": "Mann",
      "fullname": "Erick Mann",
      "phone_number": "639000000000",
      "gender": "Male",
      "email": "juan.delacruz@example.com"
    },
    "report_type": {
      "id": "0ef6d51a-75be-4ff5-9259-e7f080504f48",
      "code": "crime",
      "name": "Crime",
      "img_url": null
    },
    "subject": "consequatur",
    "message": "Quaerat consequatur vel eaque est ea nobis.",
    "evidences": [
      "http://placeimg.com/640/480",
      "http://placeimg.com/640/480"
    ],
    "address": {
      "region": {
        "code": "040000000",
        "name": "REGION IV-A (CALABARZON)"
      },
      "province": {
        "code": "042100000",
        "name": "CAVITE"
      },
      "municipality": {
        "code": "042111000",
        "name": "KAWIT"
      },
      "barangay": {
        "code": "042111011",
        "name": "Toclong"
      },
      "latitude": "14.60",
      "longitude": "120.98",
      "country_code": "PH",
      "country_name": "Philippines"
    },
    "status": "PENDING",
    "formatted_status": "Pending",
    "history": [
      {
        "status": "PENDING",
        "formatted_status": "Pending",
        "remarks": null,
        "created_at": "Jul 18, 2026 11:41:22 PM"
      }
    ],
    "created_at": "Jul 18, 2026 11:41:22 PM"
  }
}


Postman Collection for the Face Liveness REST API. Contains the Create Session and Get Verification Result endpoints with automatic session token propagation.

Create Session
Documentation
Test
POST
{{baseUrl}}/v1/liveness/session
Initializes a liveness session. Send the payload configuring the action (redirect, post, close) to receive a dynamic verification URL and session token.

Request Body Parameters:
Parameter	Type	Required	Description
action	string	Yes	The user flow action to execute upon verification completion. Supported values: redirect, post, close.
callback_url	string	Yes (for redirect flow)	The destination URL where the user is redirected. Only applicable when action is redirect.
delay	integer	No	Delay in milliseconds to show the completion check screen before redirecting or closing. Defaults to 3000.
Headers
Key	Value
x-api-key	{{apiKey}}
Content-Type	application/json
Body · raw
Request body
{
  "action": "redirect",
  "callback_url": "https://your-app.com/callback",
  "delay": 3000
}
Example request
cURL
curl --request POST \
  --url '{{baseUrl}}/v1/liveness/session' \
  --header 'x-api-key: {{apiKey}}' \
  --header 'Content-Type: application/json' \
  --data '{
  "action": "redirect",
  "callback_url": "https://your-app.com/callback",
  "delay": 3000
}'
Example responses

201
Redirect Flow Example

201
Post Message Flow Example

201
Close Flow Example
Response body · 201 Created
{
  "token": "00000000-0000-0000-0000-000000000000",
  "url": "https://hackathon-face-liveness.e.gov.ph/liveness?token=00000000-0000-0000-0000-000000000000&action=redirect&callbackUrl=https%3A%2F%2Fyour-app.com%2Fcallback&delay=3000"
}


Postman Collection for the Face Liveness REST API. Contains the Create Session and Get Verification Result endpoints with automatic session token propagation.

Get Verification Result
Documentation
Test
GET
{{baseUrl}}/v1/liveness/result/{{sessionToken}}
Protected backend-to-backend endpoint to retrieve the final verification result (status, confidence score, and pre-signed selfie url) for a session using the verification token.

Recommended Security Threshold:
Verification Status: Must be exactly "SUCCEEDED".
Confidence Score Threshold: Must be 95.0 or higher (out of 100.0).
Spoof Handling: If the score is below 95.0, your application should reject the session as high-risk and request a retry.
Headers
Key	Value
x-api-key	{{apiKey}}
Example request
cURL
curl --request GET \
  --url '{{baseUrl}}/v1/liveness/result/{{sessionToken}}' \
  --header 'x-api-key: {{apiKey}}'
Example responses

200
Get Verification Result Example
Response body · 200 OK
{
  "status": "SUCCEEDED",
  "confidence_score": 98.71,
  "reference_image_url": "https://face-liveness-audit-staging-tokyo.s3.ap-northeast-1.amazonaws.com/liveness-audits/00000000-0000-0000-0000-000000000000/reference.jpg?AWSAccessKeyId=..."
}
