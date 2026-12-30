import { NextResponse } from "next/server";
import { createPublicSupabase } from "@/lib/supabase";

const services = new Set([
  "Custom tattoo",
  "Black & grey realism",
  "Fine line",
  "Cover-up consultation",
  "Touch-up",
]);

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Honeypot field for basic bot filtering.
    if (typeof body.website === "string" && body.website.trim()) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    const name = String(body.name ?? "").trim().slice(0, 100);
    const email = String(body.email ?? "").trim().toLowerCase().slice(0, 200);
    const phone = String(body.phone ?? "").trim().slice(0, 40);
    const service = String(body.service ?? "");
    const date = String(body.date ?? "");
    const time = String(body.time ?? "");
    const idea = String(body.idea ?? "").trim().slice(0, 3000);
    const referenceImagePath = body.referenceImagePath
      ? String(body.referenceImagePath).slice(0, 500)
      : null;

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !services.has(service) || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !/^\d{2}:\d{2}$/.test(time) || !idea) {
      return NextResponse.json({ error: "Kontrollo te dhenat e formularit." }, { status: 400 });
    }

    const selected = new Date(date + "T00:00:00.000Z");
    if (Number.isNaN(selected.getTime()) || selected.toISOString().slice(0, 10) !== date || date < new Date().toISOString().slice(0, 10)) {
      return NextResponse.json({ error: "Data nuk eshte e vlefshme." }, { status: 400 });
    }

    const supabase = createPublicSupabase();
    const { data: existing, error: availabilityError } = await supabase
      .from("bookings")
      .select("appointment_time")
      .eq("appointment_date", date)
      .in("status", ["pending", "confirmed"]);

    if (availabilityError) {
      return NextResponse.json({ error: "Nuk mund te kontrollojme oraret tani." }, { status: 503 });
    }

    if ((existing ?? []).some((item) => String(item.appointment_time).slice(0, 5) === time)) {
      return NextResponse.json({ error: "Ky orar sapo u rezervua. Zgjidh nje orar tjeter." }, { status: 409 });
    }

    const { error } = await supabase.from("bookings").insert({
      customer_name: name,
      email,
      phone: phone || null,
      service,
      appointment_date: date,
      appointment_time: time,
      idea,
      reference_image_path: referenceImagePath,
      status: "pending",
    });

    if (error?.code === "23505") {
      return NextResponse.json({ error: "Ky orar sapo u rezervua. Zgjidh nje orar tjeter." }, { status: 409 });
    }
    if (error) {
      return NextResponse.json({ error: "Rezervimi nuk u ruajt. Provo perseri." }, { status: 500 });
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Sherbimi i rezervimeve nuk eshte konfiguruar ende." }, { status: 503 });
  }
}
