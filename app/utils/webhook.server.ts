export async function sendAppInstallWebhook(payload: any) {
    const webhookUrl = "https://demo.aaagency.cloud/webhook/fb03aef2-f4c3-4543-ae7a-f9c89acf27ab";

    try {
        const response = await fetch(webhookUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            console.error("Failed to send app install webhook:", await response.text());
            throw new Error(`Failed to send webhook: ${response.statusText}`);
        }

        return true;
    } catch (error) {
        console.error("Error sending app install webhook:", error);
        throw error;
    }
}
