"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { SESSION_COOKIE } from "@/lib/constants";
import { safeHttpUrl } from "@/lib/input-safety";
import { canManageAccount } from "@/lib/account-policy";
import { digestSessionToken, isSessionToken, newSessionToken, validPassword, verifyPassword } from "@/lib/auth-crypto";
import { requireAdmin, requireOwner, requireUser } from "@/lib/session";
import { isBookingOpen, recordingHappened } from "@/lib/scheduling";
import {
  createBooking,
  createRecordingReport,
  createTeamMember,
  deleteBooking,
  getBookingById,
  getOrCreateWeek,
  getTeamMemberById,
  getWeekById,
  listAllWeeks,
  listBookingsForWeek,
  reorderAndSchedule,
  setBookingVideoLink,
  setTeamMemberActive,
  setTeamMemberPassword,
  setTeamMemberRole,
  setWeekBlocked,
  updateBooking,
  beginLoginAttempt,
  createAuthSession,
  createTrustedMemberSession,
  issueAdminInvitation,
  redeemAdminInvitation,
  revokeAuthSession,
  type BriefingInput,
} from "@/lib/db";

// ---------- Autenticação ----------

export async function loginAction(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  const password = String(formData.get("password") || "");
  if (!name || name.length > 120 || !validPassword(password)) redirect("/login?erro=1");
  const attempt = await beginLoginAttempt(name);
  if (!attempt || !(await verifyPassword(password, attempt.password_hash))) {
    redirect("/login?erro=1");
  }
  const cookieStore = await cookies();
  const previous = cookieStore.get(SESSION_COOKIE)?.value;
  if (previous && isSessionToken(previous)) await revokeAuthSession(digestSessionToken(previous));
  const token = newSessionToken();
  if (!(await createAuthSession(attempt, digestSessionToken(token)))) redirect("/login?erro=1");
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect("/");
}

export async function memberLoginAction(formData: FormData) {
  if (process.env.AGENDA_TRUSTED_MEMBER_ACCESS !== "1") redirect("/login?erro=1");
  const id = String(formData.get("memberId") || "");
  if (!id || id.length > 128) redirect("/login?erro=1");
  const cookieStore = await cookies();
  const previous = cookieStore.get(SESSION_COOKIE)?.value;
  const token = newSessionToken();
  if (!(await createTrustedMemberSession(id, digestSessionToken(token)))) redirect("/login?erro=1");
  if (previous && isSessionToken(previous)) await revokeAuthSession(digestSessionToken(previous));
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
    path: "/", maxAge: 60 * 60 * 24 * 7,
  });
  redirect("/");
}

export async function logoutAction() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token && isSessionToken(token)) await revokeAuthSession(digestSessionToken(token));
  cookieStore.delete(SESSION_COOKIE);
  redirect("/login");
}

// ---------- Reservas / briefing ----------

function readBriefing(formData: FormData): BriefingInput {
  const scriptLinks = safeHttpUrl(String(formData.get("scriptLinks") || "").trim());
  if (!scriptLinks) throw new Error("Informe um link HTTP ou HTTPS válido para o roteiro.");
  return {
    videoCount: Math.max(1, Number(formData.get("videoCount") || 1)),
    theme: String(formData.get("theme") || "").trim(),
    subjects: String(formData.get("subjects") || "").trim(),
    requester: String(formData.get("requester") || "").trim(),
    logo: String(formData.get("logo") || "").trim(),
    musicStyle: String(formData.get("musicStyle") || "").trim(),
    tone: String(formData.get("tone") || "").trim(),
    extraNotes: String(formData.get("extraNotes") || "").trim() || undefined,
    scriptLinks,
  };
}

export async function createBookingAction(formData: FormData) {
  const user = await requireUser();
  const weekDate = String(formData.get("weekDate") || "");
  const durationMin = Math.max(5, Number(formData.get("durationMin") || 0));
  const briefing = readBriefing(formData);

  if (!weekDate || !durationMin || !briefing.theme || !briefing.requester || !briefing.scriptLinks) {
    throw new Error("Preencha todos os campos obrigatórios, incluindo o link do roteiro.");
  }

  const week = await getOrCreateWeek(weekDate);
  if (user.role !== "admin") {
    if (week.is_blocked) throw new Error("Esta semana está bloqueada para gravações.");
    if (!isBookingOpen(weekDate)) {
      throw new Error("O prazo para agendar/alterar esta semana já encerrou (sexta-feira às 12h, horário de Brasília).");
    }
  }

  // Admin pode determinar um responsável diferente para a gravação
  const forMemberId = user.role === "admin" ? String(formData.get("forMemberId") || "").trim() : "";
  const bookingMemberId = forMemberId || user.id;

  const booking = await createBooking({
    weekDate,
    teamMemberId: bookingMemberId,
    durationMin,
    briefing,
  });

  revalidatePath(`/segunda/${weekDate}`);
  revalidatePath("/");
  revalidatePath("/admin");
  redirect(`/segunda/${weekDate}?reservado=${booking.id}`);
}

export async function createExtraBookingAction(formData: FormData) {
  const user = await requireUser();
  const weekDate = String(formData.get("weekDate") || "");
  const durationMin = Math.max(5, Number(formData.get("durationMin") || 0));
  const briefing = readBriefing(formData);

  if (!weekDate || !durationMin || !briefing.theme || !briefing.requester || !briefing.scriptLinks) {
    throw new Error("Preencha todos os campos obrigatórios, incluindo o link do roteiro.");
  }

  await createBooking({
    weekDate,
    teamMemberId: user.id,
    durationMin,
    briefing,
    isExtra: true,
  });

  revalidatePath("/minhas-reservas");
  revalidatePath(`/admin/segunda/${weekDate}`);
  redirect("/minhas-reservas?extra=1");
}

// ---------- Manutenção: recalcular horários desatualizados ----------
// Reservas editadas antes da correção do bug de recalculo podem ter
// start_time/end_time desatualizados em relação à duration_min atual.
// Esta ação reaplica reorderAndSchedule em toda semana já organizada,
// usando a ordem e as lacunas (gap_before_min) já salvas, sem alterar
// nada além de start_time/end_time/order. Segura para rodar quantas
// vezes for preciso (idempotente quando os dados já estão corretos).
export async function recalculateAllSchedulesAction() {
  await requireAdmin();

  const weeks = await listAllWeeks();
  let weeksFixed = 0;
  for (const week of weeks) {
    const bookings = await listBookingsForWeek(week.id);
    const alreadyScheduled = bookings.some((b) => b.start_time && b.end_time);
    if (alreadyScheduled && bookings.length > 0) {
      await reorderAndSchedule(week.id, bookings.map((b) => b.id));
      weeksFixed++;
    }
  }

  revalidatePath("/admin");
  revalidatePath("/");
  for (const week of weeks) {
    revalidatePath(`/segunda/${week.date}`);
    revalidatePath(`/admin/segunda/${week.date}`);
  }

  redirect(`/admin?recalculado=${weeksFixed}`);
}

// ---------- Editar reserva ----------

export async function updateBookingAction(formData: FormData) {
  const user = await requireUser();
  const bookingId = String(formData.get("bookingId") || "");
  const durationMin = Math.max(5, Number(formData.get("durationMin") || 0));
  const briefing = readBriefing(formData);

  if (!bookingId || !durationMin || !briefing.theme || !briefing.requester || !briefing.scriptLinks) {
    throw new Error("Preencha todos os campos obrigatórios.");
  }

  const booking = await getBookingById(bookingId);
  if (!booking) throw new Error("Reserva não encontrada.");

  const isOwner = booking.team_member_id === user.id;
  if (!isOwner && user.role !== "admin") {
    throw new Error("Você não pode editar esta reserva.");
  }

  const week = await getWeekById(booking.week_id);
  if (!week) throw new Error("Semana não encontrada.");

  if (user.role !== "admin" && isOwner) {
    if (!isBookingOpen(week.date)) {
      throw new Error("O prazo para alterar esta reserva já encerrou (sexta-feira às 12h, horário de Brasília).");
    }
  }

  await updateBooking(bookingId, durationMin, briefing);

  // Se a semana já tinha horários organizados pelo admin, recalcula os horários
  // de todas as reservas para que continuem consistentes com a nova duração
  // (sem isso, o horário de início/fim ficava desatualizado e não somava com
  // a duração mostrada).
  const weekBookings = await listBookingsForWeek(week.id);
  const weekAlreadyScheduled = weekBookings.some((b) => b.start_time && b.end_time);
  if (weekAlreadyScheduled) {
    await reorderAndSchedule(week.id, weekBookings.map((b) => b.id));
  }

  revalidatePath(`/segunda/${week.date}`);
  revalidatePath(`/admin/segunda/${week.date}`);
  revalidatePath("/minhas-reservas");
  revalidatePath("/");

  if (!isOwner && user.role === "admin") {
    redirect(`/admin/segunda/${week.date}`);
  }
  redirect(`/minhas-reservas?editado=1`);
}

// ---------- Cancelamento de reserva ----------

export async function cancelBookingAction(formData: FormData) {
  const user = await requireUser();
  const bookingId = String(formData.get("bookingId") || "");
  const redirectTo = String(formData.get("redirectTo") || "/minhas-reservas");

  const booking = await getBookingById(bookingId);
  if (!booking) throw new Error("Reserva não encontrada.");

  const isOwner = booking.team_member_id === user.id;
  if (!isOwner && user.role !== "admin") {
    throw new Error("Você não pode cancelar esta reserva.");
  }

  if (isOwner && user.role !== "admin") {
    const week = await getWeekById(booking.week_id);
    if (week && recordingHappened(week.date)) {
      throw new Error("Não é possível cancelar após o dia da gravação.");
    }
  }

  const week = await getWeekById(booking.week_id);
  await deleteBooking(bookingId);

  if (week) {
    revalidatePath(`/segunda/${week.date}`);
    revalidatePath(`/admin/segunda/${week.date}`);
  }
  revalidatePath("/minhas-reservas");
  revalidatePath("/");
  revalidatePath("/admin");
  redirect(redirectTo === "/minhas-reservas" || redirectTo === "/" || /^\/(?:admin\/)?segunda\/\d{4}-\d{2}-\d{2}$/.test(redirectTo) ? redirectTo : "/minhas-reservas");
}

// ---------- Relatório pós-gravação ----------

export async function submitReportAction(formData: FormData) {
  const user = await requireUser();
  const bookingId = String(formData.get("bookingId") || "");
  const booking = await getBookingById(bookingId);
  if (!booking) throw new Error("Reserva não encontrada.");
  if (booking.team_member_id !== user.id && user.role !== "admin") {
    throw new Error("Você não pode enviar o relatório desta reserva.");
  }

  const reportType = String(formData.get("reportType") || "") as "all_recorded" | "missing" | "extra";
  const allRecorded = reportType !== "missing";
  const notes = String(formData.get("notes") || "").trim() || undefined;

  let missingDetails: { title: string; person: string; reason: string } | undefined;
  if (reportType === "missing") {
    missingDetails = {
      title: String(formData.get("missingTitle") || "").trim(),
      person: String(formData.get("missingPerson") || "").trim(),
      reason: String(formData.get("missingReason") || "").trim(),
    };
  }

  await createRecordingReport({
    bookingId,
    teamMemberId: user.id,
    allRecorded,
    notes,
    reportType,
    missingDetails,
  });

  const week = await getWeekById(booking.week_id);
  if (reportType === "extra" && week) {
    revalidatePath("/minhas-reservas");
    redirect(`/segunda/${week.date}/agendar-extra`);
  }

  revalidatePath("/minhas-reservas");
  redirect("/minhas-reservas?relatorio=1");
}

// ---------- Admin: semanas ----------

export async function toggleBlockWeekAction(formData: FormData) {
  await requireAdmin();
  const weekDate = String(formData.get("weekDate") || "");
  const blocked = formData.get("blocked") === "on";
  const reason = String(formData.get("reason") || "").trim() || undefined;
  await setWeekBlocked(weekDate, blocked, reason);
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath(`/segunda/${weekDate}`);
  redirect("/admin");
}

// ---------- Admin: reordenar / horários ----------

export async function reorderAction(
  weekId: string,
  weekDate: string,
  orderedIds: string[],
  gaps?: Record<string, number>
) {
  await requireAdmin();
  await reorderAndSchedule(weekId, orderedIds, gaps);
  revalidatePath(`/admin/segunda/${weekDate}`);
  revalidatePath(`/segunda/${weekDate}`);
  revalidatePath("/");
}

// ---------- Admin: link do vídeo final ----------

export async function setVideoLinkAction(formData: FormData) {
  await requireAdmin();
  const bookingId = String(formData.get("bookingId") || "");
  const weekDate = String(formData.get("weekDate") || "");
  const link = String(formData.get("videoLink") || "").trim();
  const safeLink = safeHttpUrl(link);
  if (link && !safeLink) throw new Error("Informe um link HTTP ou HTTPS válido.");
  await setBookingVideoLink(bookingId, safeLink ?? "");
  revalidatePath(`/admin/segunda/${weekDate}`);
  revalidatePath("/minhas-reservas");
  redirect(`/admin/segunda/${weekDate}`);
}

// ---------- Admin: equipe ----------

export async function addTeamMemberAction(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  if (!name) throw new Error("Informe um nome.");
  await createTeamMember(name, "member");
  revalidatePath("/admin");
  redirect("/admin");
}

export async function toggleMemberActiveAction(formData: FormData) {
  const user = await requireAdmin();
  const id = String(formData.get("id") || "");
  if (id === user.id) throw new Error("Você não pode alterar seu próprio perfil desta forma.");
  const member = await getTeamMemberById(id);
  if (!member) throw new Error("Pessoa não encontrada.");
  if (!canManageAccount(user, member, "active")) throw new Error("Somente o proprietário pode gerenciar administradores.");
  await setTeamMemberActive(id, !member.active, user.is_owner === 1);
  revalidatePath("/admin");
  redirect("/admin");
}

export async function toggleMemberRoleAction(formData: FormData) {
  const user = await requireOwner();
  const id = String(formData.get("id") || "");
  if (id === user.id) throw new Error("Você não pode alterar seu próprio perfil desta forma.");
  const member = await getTeamMemberById(id);
  if (!member) throw new Error("Pessoa não encontrada.");
  if (!canManageAccount(user, member, "role")) throw new Error("Não é possível alterar esse perfil.");
  await setTeamMemberRole(id, member.role === "admin" ? "member" : "admin");
  revalidatePath("/admin");
  redirect("/admin");
}

// ---------- Alterar senha ----------

export async function changePasswordAction(formData: FormData) {
  const user = await requireAdmin();
  const currentPassword = String(formData.get("currentPassword") || "");
  const newPassword = String(formData.get("newPassword") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");
  if (!validPassword(newPassword)) throw new Error("A nova senha deve ter de 12 a 128 caracteres.");
  if (newPassword !== confirmPassword) throw new Error("As senhas não coincidem.");
  const attempt = await beginLoginAttempt(user.name);
  if (!attempt || !(await verifyPassword(currentPassword, attempt.password_hash))) redirect("/conta?erro=1");
  if (!(await setTeamMemberPassword(user.id, newPassword, attempt.auth_version))) redirect("/conta?erro=1");
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login?senhaAlterada=1");
}

export async function createAdminInvitationAction(
  _previous: { code?: string; error?: string },
  formData: FormData
): Promise<{ code?: string; error?: string }> {
  const user = await requireOwner();
  const id = String(formData.get("id") || "");
  const member = await getTeamMemberById(id);
  if (!member || !member.active || !canManageAccount(user, member, "password"))
    return { error: "Não foi possível criar um convite para este perfil." };
  const code = newSessionToken();
  const created = await issueAdminInvitation(id, digestSessionToken(code));
  return created ? { code } : { error: "Não foi possível criar o convite." };
}

export async function activateAdminAction(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  const code = String(formData.get("code") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const confirmation = String(formData.get("confirmPassword") || "");
  if (!name || name.length > 120 || !isSessionToken(code) || !validPassword(password) || password !== confirmation)
    redirect("/primeiro-acesso?erro=1");
  if (!(await redeemAdminInvitation(name, digestSessionToken(code), password)))
    redirect("/primeiro-acesso?erro=1");
  redirect("/login?senhaAlterada=1");
}

