import { env } from "../env.js";
import { providerFetch } from "../lib/http.js";

type EmessageResponse = {
  data: {
    message: string;
  };
};

export async function pushSms(number: string, message: string): Promise<EmessageResponse> {
  return providerFetch<EmessageResponse>(
    `${env.EMESSAGE_BASE_URL}/messaging/v1/sms/push`,
    {
      method: "POST",
      headers: {
        "X-EMESSAGE-Auth": env.EMESSAGE_API_TOKEN!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ number, message }),
    },
  );
}
