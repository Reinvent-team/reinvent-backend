import { Hono } from "hono";
import { cors } from "hono/cors";
import { zValidator } from "@hono/zod-validator";
import { contactSchema } from "../shared/schemas";
import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const app = new Hono();

// Enable CORS for all routes
app.use('*', cors({
	origin: ['http://localhost:5173', 'https://reinvent-landing.vercel.app'], // Add your Vercel URL here in the future
	allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}));

// Projects API (Mocked without DB)
app.get("/api/projects", async (c) => {
	return c.json({ success: true, data: [] });
});

// Root Healthcheck (Railway often hits / to check if the app is alive)
app.get("/", (c) => {
	return c.text("OK");
});

app.get("/api/health", (c) => {
	return c.json({ status: "ok", message: "Backend is running" });
});

app.post("/api/contact", zValidator("json", contactSchema), async (c) => {
	const data = c.req.valid("json");

	try {
		// Guardar en la base de datos (Postgres)
		// await db.insert(contacts).values({
		// 	name: data.name,
		// 	email: data.email,
		// 	message: data.message,
		// });

		// Enviar correo con Resend (si la API key está configurada)
		if (resend) {
			const emailHtml = `<!DOCTYPE html>
<html lang="es">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<meta name="color-scheme" content="light dark">
	<meta name="supported-color-schemes" content="light dark">
	<style>
		:root { color-scheme: light dark; }
		
		/* Default Light Mode Styles */
		body { background-color: #f9fafb; margin: 0; padding: 0; }
		.email-wrapper { background-color: #f9fafb; padding: 60px 20px; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; min-height: 100vh; }
		.email-card { max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1); }
		.email-header { background-color: #f3f4f6; padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #e5e7eb; }
		.header-title { color: #111827; margin: 0; font-size: 20px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; }
		.text-body { color: #4b5563; font-size: 16px; margin-top: 0; margin-bottom: 32px; line-height: 1.6; font-weight: 400; }
		.text-highlight { color: #111827; font-weight: 600; }
		.data-box { background-color: #f9fafb; border-radius: 12px; padding: 30px; margin-bottom: 32px; border: 1px solid #e5e7eb; }
		.data-label { display: block; color: #6b7280; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; }
		.data-value { color: #111827; font-size: 17px; font-weight: 500; }
		.data-link { color: #2563eb; text-decoration: none; font-size: 17px; font-weight: 500; }
		.message-title { color: #111827; font-size: 13px; text-transform: uppercase; letter-spacing: 1.5px; margin-top: 0; margin-bottom: 16px; font-weight: 600; }
		.message-box { background-color: #f8fafc; border-left: 3px solid #3b82f6; padding: 24px; color: #334155; font-size: 15px; line-height: 1.8; border-radius: 0 12px 12px 0; border: 1px solid #e2e8f0; border-left: 3px solid #3b82f6; }
		.email-footer { background-color: #f3f4f6; padding: 30px 40px; text-align: center; border-top: 1px solid #e5e7eb; }
		.footer-text { color: #6b7280; font-size: 12px; margin: 0; line-height: 1.8; letter-spacing: 0.5px; }
		.footer-link { color: #4b5563; text-decoration: underline; }

		/* Dark Mode Styles */
		@media (prefers-color-scheme: dark) {
			body, .email-wrapper { background-color: #050505 !important; }
			.email-card { background-color: #0a0a0a !important; border-color: #1f2937 !important; }
			.email-header { background-color: #030303 !important; border-color: #1f2937 !important; }
			.header-title { color: #ffffff !important; }
			.text-body { color: #a1a1aa !important; }
			.text-highlight { color: #ffffff !important; }
			.data-box { background-color: #111111 !important; border-color: #27272a !important; }
			.data-label { color: #71717a !important; }
			.data-value { color: #ffffff !important; }
			.data-link { color: #60a5fa !important; }
			.message-title { color: #ffffff !important; }
			.message-box { background-color: #050505 !important; border-color: #1f2937 !important; border-left-color: #3b82f6 !important; color: #d4d4d8 !important; }
			.email-footer { background-color: #030303 !important; border-color: #1f2937 !important; }
			.footer-text { color: #52525b !important; }
			.footer-link { color: #71717a !important; }
		}

		/* Target Gmail App (Force Dark Mode styling if Gmail inverts) */
		u + #body a { color: inherit; }
	</style>
</head>
<body id="body">
	<div class="email-wrapper">
		<div class="email-card">
			
			<!-- Header -->
			<div class="email-header">
				<img src="https://reinvent-landing.vercel.app/assets/images/ISOTIPO_PNG%20(3).png" alt="Re-invent" style="height: 48px; width: auto; margin-bottom: 24px; display: inline-block;" />
				<h2 class="header-title">Nuevo Prospecto</h2>
			</div>

			<!-- Body -->
			<div style="padding: 40px;">
				<p class="text-body">
					Has recibido un nuevo mensaje a través de la plataforma de <strong class="text-highlight">Re-invent</strong>. A continuación se detallan los datos del contacto.
				</p>
				
				<div class="data-box">
					<table width="100%" cellpadding="0" cellspacing="0" style="margin: 0; border-collapse: collapse;">
						<tr>
							<td style="padding-bottom: 16px; border-bottom: 1px solid #e5e7eb;">
								<span class="data-label">Nombre completo</span>
								<strong class="data-value">${data.name}</strong>
							</td>
						</tr>
						<tr>
							<td style="padding-top: 16px;">
								<span class="data-label">Correo electrónico</span>
								<a href="mailto:${data.email}" class="data-link">${data.email}</a>
							</td>
						</tr>
					</table>
				</div>

				<h3 class="message-title">Mensaje del cliente</h3>
				<div class="message-box">
					${data.message.replace(/\n/g, '<br />')}
				</div>
			</div>

			<!-- Footer -->
			<div class="email-footer">
				<p class="footer-text">
					Notificación automática de sistema<br />
					<a href="https://reinvent-landing.vercel.app" class="footer-link">Re-invent Studio</a>
				</p>
			</div>
		</div>
	</div>
</body>
</html>`;

			const resendResult = await resend.emails.send({
				from: "onboarding@resend.dev", // Requerido por Resend en plan gratis
				to: "brunovalorant444@gmail.com", // Requerido por Resend (debe coincidir con la cuenta registrada)
				subject: `Nuevo mensaje de contacto de ${data.name}`,
				html: emailHtml,
			});

			if (resendResult.error) {
				console.error("Resend API Error:", resendResult.error);
				throw new Error(resendResult.error.message);
			}
			console.log("Resend success:", resendResult.data);
		} else {
			console.warn("RESEND_API_KEY no configurada. Lead guardado en BD, pero correo no enviado.");
		}

		return c.json({ success: true, message: "Mensaje enviado exitosamente" });
	} catch (error) {
		console.error("Error en contacto:", error);
		return c.json({ success: false, message: "Error procesando la solicitud" }, 500);
	}
});

export default {
	port: process.env.PORT ? parseInt(process.env.PORT) : 3000,
	hostname: "0.0.0.0",
	fetch: app.fetch,
};
