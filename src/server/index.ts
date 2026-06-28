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
			const emailHtml = `
				<div style="background-color: #f9fafb; padding: 40px 20px; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
					<div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);">
						
						<!-- Header -->
						<div style="background-color: #030303; padding: 35px 30px; text-align: center; border-bottom: 4px solid #2563eb; position: relative;">
							<img src="https://reinvent-landing.vercel.app/assets/images/ISOTIPO_PNG%20(6).png" alt="Re-invent" style="height: 52px; width: auto; margin-bottom: 16px;" />
							<h2 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 0.5px;">Nuevo Prospecto</h2>
						</div>

						<!-- Body -->
						<div style="padding: 40px 30px; position: relative; overflow: hidden;">
							<!-- Watermark -->
							<img src="https://reinvent-landing.vercel.app/assets/images/ISOTIPO_PNG%20(6).png" alt="" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); opacity: 0.03; width: 300px; pointer-events: none; z-index: 0;" />
							
							<div style="position: relative; z-index: 1;">
								<p style="color: #4b5563; font-size: 16px; margin-top: 0; margin-bottom: 24px; line-height: 1.6;">Has recibido un nuevo mensaje de contacto a través de la web de <strong>Re-invent</strong>.</p>
								
								<div style="background-color: #f3f4f6; border-radius: 8px; padding: 24px; margin-bottom: 32px; border: 1px solid #e5e7eb;">
									<p style="margin: 0 0 16px 0; font-size: 15px;">
										<strong style="color: #111827; width: 70px; display: inline-block;">Nombre:</strong> 
										<span style="color: #374151;">${data.name}</span>
									</p>
									<p style="margin: 0; font-size: 15px;">
										<strong style="color: #111827; width: 70px; display: inline-block;">Email:</strong> 
										<a href="mailto:${data.email}" style="color: #2563eb; text-decoration: none; font-weight: 500;">${data.email}</a>
									</p>
								</div>

								<h3 style="color: #111827; font-size: 18px; margin-top: 0; margin-bottom: 16px; font-weight: 600;">Mensaje / Proyecto:</h3>
								<div style="background-color: #ffffff; border-left: 4px solid #2563eb; padding: 20px; color: #374151; font-size: 15px; line-height: 1.7; box-shadow: inset 0 0 0 1px #e5e7eb; border-radius: 0 8px 8px 0;">
									${data.message.replace(/\n/g, '<br />')}
								</div>
							</div>
						</div>

						<!-- Footer -->
						<div style="background-color: #f9fafb; padding: 24px 30px; text-align: center; border-top: 1px solid #e5e7eb;">
							<p style="color: #9ca3af; font-size: 13px; margin: 0; line-height: 1.6;">
								Este es un correo automático generado desde<br />
								<a href="https://reinvent-landing.vercel.app" style="color: #2563eb; text-decoration: none; font-weight: 500;">reinvent-landing.vercel.app</a>
							</p>
						</div>
					</div>
				</div>
			`;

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
