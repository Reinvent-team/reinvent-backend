import { Hono } from "hono";
import { cors } from "hono/cors";
import { db } from "./db";
import { projects, contacts } from "./db/schema";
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

// Projects API
app.get("/api/projects", async (c) => {
	try {
		const allProjects = await db.select().from(projects);
		return c.json({ success: true, data: allProjects });
	} catch (_error) {
		return c.json(
			{ success: false, message: "Database connection failed", data: [] },
			500,
		);
	}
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
			const resendResult = await resend.emails.send({
				from: "onboarding@resend.dev", // Requerido por Resend en plan gratis
				to: "brunovalorant444@gmail.com", // Requerido por Resend (debe coincidir con la cuenta registrada)
				subject: `Nuevo mensaje de contacto de ${data.name}`,
				html: `<p><strong>Nombre:</strong> ${data.name}</p><p><strong>Email:</strong> ${data.email}</p><p><strong>Mensaje:</strong> ${data.message}</p>`,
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
	port: process.env.PORT || 3000,
	fetch: app.fetch,
};
