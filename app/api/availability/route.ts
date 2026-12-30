import { NextResponse } from "next/server";
import { createPublicSupabase } from "@/lib/supabase";

const slots = ["10:00", "11:30", "13:00", "14:30", "16:00", "17:30"];

export async function GET(request: Request) {
  try {
    const date = new URL(request.url).searchParams.get("date") ?? "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: "Date is required." }, { status: 400 });
    }

    const supabase = createPublicSupabase();
    const [{ data: bookings, error: bookingsError }, { data: blocked, error: blockedError }] =
      await Promise.all([
        supabase.from("bookings").select("appointment_time").eq("appointment_date", date)
          .in("status", ["pending", "confirmed"]),
        supabase.from("blocked_dates").select("date").eq("date", date).maybeSingle(),
      ]);

    if (bookingsError || blockedError) {
      return NextResponse.json({ error: "Availability is not configured." }, { status: 503 });
    }

    const taken = new Set((bookings ?? []).map((item) => String(item.appointment_time).slice(0, 5)));
    return NextResponse.json({
      available: !blocked,
      times: blocked ? [] : slots.filter((slot) => !taken.has(slot)),
    });
  } catch {
    return NextResponse.json({ error: "Availability is not configured." }, { status: 503 });
  }
}
