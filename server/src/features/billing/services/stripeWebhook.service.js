"use strict";

const { prisma } = require("../../../shared/infra/prisma");

const PROVIDER = "stripe";
const HANDLED_SUBSCRIPTION_EVENTS = new Set([
  "customer.subscription.created",
  "customer.subscription.updated",
]);

const getId = (value) =>
  typeof value === "string" ? value : value?.id || null;

const getEventObject = (event) => {
  const eventObject = event?.data?.object;
  if (!eventObject || typeof eventObject !== "object") {
    throw new Error("Événement Stripe sans objet data.object.");
  }
  return eventObject;
};

const toDate = (seconds) => {
  if (seconds === undefined || seconds === null) return null;
  if (!Number.isSafeInteger(seconds) || seconds <= 0) {
    throw new Error("Date de période Stripe invalide.");
  }
  return new Date(seconds * 1000);
};

const mapSubscriptionStatus = (status) => {
  switch (status) {
    case "active":
      return "ACTIVE";
    case "trialing":
      return "TRIAL";
    case "past_due":
    case "unpaid":
    case "incomplete":
    case "paused":
      return "PAST_DUE";
    case "canceled":
    case "incomplete_expired":
      return "CANCELLED";
    default:
      throw new Error(`Statut Stripe non pris en charge : ${status}.`);
  }
};

const findSubscriptionByProviderId = (tx, externalSubscriptionId) =>
  tx.workspaceSubscription.findFirst({
    where: {
      paymentProvider: PROVIDER,
      externalSubscriptionId,
    },
    select: {
      workspaceId: true,
    },
  });

const findPlan = async (tx, { externalPriceId, planCode, workspaceType }) => {
  const [pricePlan, codePlan] = await Promise.all([
    externalPriceId
      ? tx.plan.findFirst({
          where: {
            paymentProvider: PROVIDER,
            externalPriceId,
          },
          select: { id: true, paymentProvider: true, targetType: true },
        })
      : null,
    planCode
      ? tx.plan.findUnique({
          where: { code: planCode },
          select: { id: true, paymentProvider: true, targetType: true },
        })
      : null,
  ]);

  if (
    pricePlan &&
    codePlan &&
    pricePlan.id !== codePlan.id
  ) {
    throw new Error("Le prix Stripe et le code de plan ne correspondent pas.");
  }

  const plan = pricePlan || codePlan;
  if (
    !plan ||
    plan.paymentProvider !== PROVIDER ||
    plan.targetType !== workspaceType
  ) {
    throw new Error(
      "Aucun plan Stripe configuré ne correspond à cet abonnement.",
    );
  }
  return plan;
};

const resolveWorkspace = async (
  tx,
  { externalSubscriptionId, metadata },
) => {
  const providerSubscription = externalSubscriptionId
    ? await findSubscriptionByProviderId(tx, externalSubscriptionId)
    : null;
  const workspaceId = metadata?.workspaceId || providerSubscription?.workspaceId;
  if (!workspaceId) {
    throw new Error("L'événement Stripe ne permet pas de résoudre le workspace.");
  }
  if (
    providerSubscription &&
    providerSubscription.workspaceId !== workspaceId
  ) {
    throw new Error(
      "L'identifiant Stripe est déjà rattaché à un autre workspace.",
    );
  }

  const workspace = await tx.workspace.findUnique({
    where: { id: workspaceId },
    select: { id: true, type: true },
  });
  if (!workspace) throw new Error("Workspace Stripe introuvable.");

  const currentSubscription = await tx.workspaceSubscription.findUnique({
    where: { workspaceId },
    select: {
      paymentProvider: true,
      externalSubscriptionId: true,
      status: true,
    },
  });
  if (
    currentSubscription?.externalSubscriptionId &&
    (currentSubscription.paymentProvider !== PROVIDER ||
      currentSubscription.externalSubscriptionId !== externalSubscriptionId) &&
    currentSubscription.status !== "CANCELLED"
  ) {
    throw new Error(
      "Le workspace possède déjà un abonnement de paiement non annulé.",
    );
  }

  return { workspace, currentSubscription };
};

const parseSeatCount = (value) => {
  const seatCount = typeof value === "string" ? Number(value) : value;
  if (!Number.isSafeInteger(seatCount) || seatCount < 1) {
    throw new Error("Le nombre de sièges Stripe est invalide.");
  }
  return seatCount;
};

const syncSubscription = async (
  tx,
  {
    externalSubscriptionId,
    externalCustomerId,
    externalPriceId,
    planCode,
    seatCount,
    status,
    currentPeriodStart,
    currentPeriodEnd,
    metadata,
  },
) => {
  if (!externalSubscriptionId) {
    throw new Error("L'événement Stripe ne contient aucun abonnement.");
  }

  const { workspace } = await resolveWorkspace(tx, {
    externalSubscriptionId,
    metadata,
  });
  const plan = await findPlan(tx, {
    externalPriceId,
    planCode,
    workspaceType: workspace.type,
  });
  const existing = await tx.workspaceSubscription.findUnique({
    where: { workspaceId: workspace.id },
    select: { workspaceId: true },
  });
  const data = {
    planId: plan.id,
    status,
    seatCount: parseSeatCount(seatCount ?? 1),
    paymentProvider: PROVIDER,
    externalCustomerId: externalCustomerId || null,
    externalSubscriptionId,
    requestedPlanCode: null,
  };
  if (currentPeriodStart) data.currentPeriodStart = currentPeriodStart;
  if (currentPeriodEnd) data.currentPeriodEnd = currentPeriodEnd;

  if (existing) {
    await tx.workspaceSubscription.update({
      where: { workspaceId: workspace.id },
      data,
    });
  } else {
    await tx.workspaceSubscription.create({
      data: {
        workspaceId: workspace.id,
        currentPeriodStart: currentPeriodStart || null,
        currentPeriodEnd: currentPeriodEnd || null,
        ...data,
      },
    });
  }
  return { handled: true };
};

const syncProviderSubscription = async (tx, eventObject) => {
  const items = eventObject.items?.data || [];
  if (items.length > 1) {
    throw new Error("Les abonnements Stripe multi-prix ne sont pas pris en charge.");
  }
  const item = items[0];
  const periodStart =
    eventObject.current_period_start ?? item?.current_period_start;
  const periodEnd = eventObject.current_period_end ?? item?.current_period_end;

  return syncSubscription(tx, {
    externalSubscriptionId: getId(eventObject),
    externalCustomerId: getId(eventObject.customer),
    externalPriceId: getId(item?.price) || getId(item?.plan),
    planCode: eventObject.metadata?.planCode,
    seatCount: item?.quantity ?? eventObject.metadata?.seatCount ?? 1,
    status: mapSubscriptionStatus(eventObject.status),
    currentPeriodStart: toDate(periodStart),
    currentPeriodEnd: toDate(periodEnd),
    metadata: eventObject.metadata,
  });
};

const markSubscriptionStatus = async (tx, externalSubscriptionId, status) => {
  if (!externalSubscriptionId) {
    throw new Error("L'événement Stripe ne référence aucun abonnement.");
  }
  const providerSubscription = await tx.workspaceSubscription.findFirst({
    where: {
      paymentProvider: PROVIDER,
      externalSubscriptionId,
    },
    select: { workspaceId: true },
  });
  if (!providerSubscription) return { handled: false };

  const current = await tx.workspaceSubscription.findUnique({
    where: { workspaceId: providerSubscription.workspaceId },
    select: { externalSubscriptionId: true },
  });
  if (current?.externalSubscriptionId !== externalSubscriptionId) {
    return { handled: false };
  }
  await tx.workspaceSubscription.update({
    where: { workspaceId: providerSubscription.workspaceId },
    data: { status },
  });
  return { handled: true };
};

const syncCheckoutSession = async (tx, session) => {
  if (
    session.mode !== "subscription" ||
    !["paid", "no_payment_required"].includes(session.payment_status)
  ) {
    return { handled: false };
  }
  return syncSubscription(tx, {
    externalSubscriptionId: getId(session.subscription),
    externalCustomerId: getId(session.customer),
    externalPriceId: session.metadata?.externalPriceId,
    planCode: session.metadata?.planCode,
    seatCount: session.metadata?.seatCount ?? 1,
    status: session.payment_status === "paid" ? "ACTIVE" : "TRIAL",
    currentPeriodStart: null,
    currentPeriodEnd: null,
    metadata: session.metadata,
  });
};

const processEvent = async (tx, event) => {
  if (HANDLED_SUBSCRIPTION_EVENTS.has(event.type)) {
    return syncProviderSubscription(tx, getEventObject(event));
  }
  if (event.type === "customer.subscription.deleted") {
    return markSubscriptionStatus(
      tx,
      getId(getEventObject(event)),
      "CANCELLED",
    );
  }
  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    return syncCheckoutSession(tx, getEventObject(event));
  }
  if (event.type === "invoice.payment_failed") {
    const invoice = getEventObject(event);
    const subscriptionId =
      getId(invoice.subscription) ||
      getId(invoice.parent?.subscription_details?.subscription);
    return markSubscriptionStatus(tx, subscriptionId, "PAST_DUE");
  }
  return { handled: false };
};

const processStripeEvent = async (event, { now = new Date() } = {}) => {
  if (
    !event ||
    typeof event.id !== "string" ||
    !event.id ||
    typeof event.type !== "string" ||
    !event.type
  ) {
    throw new Error("Identifiant ou type d'événement Stripe invalide.");
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const where = {
        provider_eventId: { provider: PROVIDER, eventId: event.id },
      };
      const existing = await tx.billingWebhookEvent.findUnique({ where });
      if (existing?.status === "PROCESSED" && existing.processedAt) {
        return { duplicate: true, handled: false };
      }

      const storedEvent = await tx.billingWebhookEvent.create({
        data: {
          provider: PROVIDER,
          eventId: event.id,
          eventType: event.type,
          status: "PROCESSING",
        },
        select: { id: true },
      });
      const result = await processEvent(tx, event);
      await tx.billingWebhookEvent.update({
        where: { id: storedEvent.id },
        data: { status: "PROCESSED", processedAt: now },
      });
      return { duplicate: false, ...result };
    });
  } catch (error) {
    if (error.code !== "P2002") throw error;

    const existing = await prisma.billingWebhookEvent.findUnique({
      where: {
        provider_eventId: { provider: PROVIDER, eventId: event.id },
      },
    });
    if (existing?.status === "PROCESSED" && existing.processedAt) {
      return { duplicate: true, handled: false };
    }
    throw error;
  }
};

module.exports = { processStripeEvent };
