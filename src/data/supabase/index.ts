import "server-only";

import { createClient } from "@/lib/supabase/server";

import type { Repositories } from "../repositories/contracts";
import type { ProjectStatus, RecurrenceStatus } from "../repositories/types";
import {
  mapCategory,
  mapClient,
  mapExpense,
  mapOccurrence,
  mapPayment,
  mapProfile,
  mapProject,
  mapRecurringRule,
  mapStatusHistory,
  mapTemplate,
  mapWorkLog,
} from "./mappers";

const PAGE_SIZE = 1000;

type SupabaseError = { message: string } | null;
type QueryPage<T> = PromiseLike<{ data: T[] | null; error: SupabaseError }>;
type QueryOne = PromiseLike<{ data: unknown | null; error: SupabaseError }>;
type Row = Record<string, unknown>;

function throwOnError(error: SupabaseError): void {
  if (error) throw new Error(error.message);
}

function asRow(data: unknown): Row {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new Error("Réponse Supabase invalide");
  }
  return data as Row;
}

async function one<T>(query: QueryOne, map: (row: Row) => T): Promise<T> {
  const { data, error } = await query;
  throwOnError(error);
  if (data === null)
    throw new Error("L'enregistrement demandé est introuvable");
  return map(asRow(data));
}

async function maybeOne<T>(
  query: QueryOne,
  map: (row: Row) => T,
): Promise<T | null> {
  const { data, error } = await query;
  throwOnError(error);
  return data === null ? null : map(asRow(data));
}

async function all<T>(makePage: (from: number, to: number) => QueryPage<T>) {
  const result: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await makePage(from, from + PAGE_SIZE - 1);
    throwOnError(error);
    if (data === null) throw new Error("Réponse de liste Supabase invalide");
    result.push(...data);
    if (data.length < PAGE_SIZE) return result;
  }
}

export function supabaseRepositories(): Repositories {
  const auth: Repositories["auth"] = {
    async getCurrentUser() {
      const supabase = await createClient();
      const { data: authData, error: authError } =
        await supabase.auth.getUser();
      throwOnError(authError);
      if (!authData.user) throw new Error("Vous devez être connecté");

      return one(
        supabase
          .from("profiles")
          .select("*")
          .eq("id", authData.user.id)
          .single(),
        mapProfile,
      );
    },
    async updateProfile(input) {
      const supabase = await createClient();
      const { data: authData, error: authError } =
        await supabase.auth.getUser();
      throwOnError(authError);
      if (!authData.user) throw new Error("Vous devez être connecté");

      return one(
        supabase
          .from("profiles")
          .update({
            display_name: input.displayName,
            base_currency: input.baseCurrency,
            timezone: input.timezone,
          })
          .eq("id", authData.user.id)
          .select("*")
          .single(),
        mapProfile,
      );
    },
  };

  const categories: Repositories["categories"] = {
    async list(includeArchived = false) {
      const supabase = await createClient();
      return (
        await all((from, to) => {
          let query = supabase.from("categories").select("*").order("name");
          if (!includeArchived) query = query.is("archived_at", null);
          return query.range(from, to);
        })
      ).map(mapCategory);
    },
    async create(input) {
      const supabase = await createClient();
      return one(
        supabase.rpc("create_category", {
          p_name: input.name,
          p_is_default: input.isDefault,
        }),
        mapCategory,
      );
    },
    async update(id, input) {
      const supabase = await createClient();
      return one(
        supabase.rpc("update_category", {
          p_category_id: id,
          p_name: input.name,
          p_is_default: input.isDefault,
        }),
        mapCategory,
      );
    },
    async setArchived(id, archivedAt) {
      const supabase = await createClient();
      return one(
        supabase.rpc("archive_category", {
          p_category_id: id,
          p_archived_at: archivedAt,
        }),
        mapCategory,
      );
    },
  };

  const clients: Repositories["clients"] = {
    async list(includeArchived = false) {
      const supabase = await createClient();
      return (
        await all((from, to) => {
          let query = supabase.from("clients").select("*").order("id");
          if (!includeArchived) query = query.is("archived_at", null);
          return query.range(from, to);
        })
      ).map(mapClient);
    },
    async get(id) {
      const supabase = await createClient();
      return maybeOne(
        supabase.from("clients").select("*").eq("id", id).maybeSingle(),
        mapClient,
      );
    },
    async create(input) {
      const supabase = await createClient();
      return one(
        supabase
          .from("clients")
          .insert({
            type: input.type,
            first_name: input.firstName,
            last_name: input.lastName,
            company_name: input.companyName,
            address: input.address,
            phone: input.phone,
            email: input.email,
            is_self: input.isSelf,
          })
          .select("*")
          .single(),
        mapClient,
      );
    },
    async update(id, input) {
      const supabase = await createClient();
      return one(
        supabase
          .from("clients")
          .update({
            type: input.type,
            first_name: input.firstName,
            last_name: input.lastName,
            company_name: input.companyName,
            address: input.address,
            phone: input.phone,
            email: input.email,
          })
          .eq("id", id)
          .select("*")
          .single(),
        mapClient,
      );
    },
    async setArchived(id, archivedAt) {
      const supabase = await createClient();
      return one(
        supabase
          .from("clients")
          .update({ archived_at: archivedAt })
          .eq("id", id)
          .select("*")
          .single(),
        mapClient,
      );
    },
  };

  const templates: Repositories["templates"] = {
    async list(includeArchived = false) {
      const supabase = await createClient();
      return (
        await all((from, to) => {
          let query = supabase
            .from("project_templates")
            .select("*")
            .order("name");
          if (!includeArchived) query = query.is("archived_at", null);
          return query.range(from, to);
        })
      ).map(mapTemplate);
    },
    async get(id) {
      const supabase = await createClient();
      return maybeOne(
        supabase
          .from("project_templates")
          .select("*")
          .eq("id", id)
          .maybeSingle(),
        mapTemplate,
      );
    },
    async create(input) {
      const supabase = await createClient();
      return one(
        supabase
          .from("project_templates")
          .insert({
            name: input.name,
            category_id: input.categoryId,
            delivery_days: input.deliveryDays,
            min_price: input.minPrice,
            currency: input.currency,
            deliverables: input.deliverables,
          })
          .select("*")
          .single(),
        mapTemplate,
      );
    },
    async update(id, input) {
      const supabase = await createClient();
      return one(
        supabase
          .from("project_templates")
          .update({
            name: input.name,
            category_id: input.categoryId,
            delivery_days: input.deliveryDays,
            min_price: input.minPrice,
            currency: input.currency,
            deliverables: input.deliverables,
          })
          .eq("id", id)
          .select("*")
          .single(),
        mapTemplate,
      );
    },
    async setArchived(id, archivedAt) {
      const supabase = await createClient();
      return one(
        supabase
          .from("project_templates")
          .update({ archived_at: archivedAt })
          .eq("id", id)
          .select("*")
          .single(),
        mapTemplate,
      );
    },
  };

  const projects: Repositories["projects"] = {
    async list(status?: ProjectStatus) {
      const supabase = await createClient();
      return (
        await all((from, to) => {
          let query = supabase
            .from("projects")
            .select("*")
            .is("archived_at", null)
            .order("start_date", { ascending: false })
            .order("id");
          if (status) query = query.eq("status", status);
          return query.range(from, to);
        })
      ).map(mapProject);
    },
    async get(id) {
      const supabase = await createClient();
      return maybeOne(
        supabase.from("projects").select("*").eq("id", id).maybeSingle(),
        mapProject,
      );
    },
    async create(input) {
      const supabase = await createClient();
      return one(
        supabase
          .from("projects")
          .insert({
            client_id: input.clientId,
            category_id: input.categoryId,
            template_id: input.templateId,
            name: input.name,
            status: input.status,
            billing_mode: input.billingMode,
            start_date: input.startDate,
            due_date: input.dueDate,
            completed_at: input.completedAt,
            total_price: input.totalPrice,
            currency: input.currency,
            retained_amount: input.retainedAmount,
            retained_fx_rate: input.retainedFxRate,
            deliverables: input.deliverables,
          })
          .select("*")
          .single(),
        mapProject,
      );
    },
    async setStatus(id, status, changedOn) {
      const supabase = await createClient();
      return one(
        supabase.rpc("set_project_status", {
          p_project_id: id,
          p_status: status,
          p_changed_on: changedOn,
        }),
        mapProject,
      );
    },
    async cancel(id, retainedAmount, retainedFxRate, changedOn, refund) {
      const supabase = await createClient();
      return one(
        supabase.rpc("cancel_project", {
          p_project_id: id,
          p_retained_amount: retainedAmount,
          p_retained_fx_rate: retainedFxRate,
          p_changed_on: changedOn,
          p_refund_amount: refund?.amount ?? null,
          p_refund_fx_rate: refund?.fxRate ?? null,
        }),
        mapProject,
      );
    },
  };

  const workLogs: Repositories["workLogs"] = {
    async listByProject(projectId) {
      const supabase = await createClient();
      return (
        await all((from, to) =>
          supabase
            .from("work_logs")
            .select("*")
            .eq("project_id", projectId)
            .order("work_date", { ascending: false })
            .range(from, to),
        )
      ).map(mapWorkLog);
    },
    async upsert(input) {
      const supabase = await createClient();
      return one(
        supabase
          .from("work_logs")
          .upsert(
            {
              project_id: input.projectId,
              work_date: input.workDate,
              note: input.note,
            },
            { onConflict: "project_id,work_date" },
          )
          .select("*")
          .single(),
        mapWorkLog,
      );
    },
    async validateDay(projectId, workDate) {
      return workLogs.upsert({ projectId, workDate, note: null });
    },
    async remove(projectId, workDate) {
      const supabase = await createClient();
      const result = await supabase
        .from("work_logs")
        .delete()
        .eq("project_id", projectId)
        .eq("work_date", workDate)
        .select("id");
      throwOnError(result.error);
    },
  };

  const statusHistory: Repositories["statusHistory"] = {
    async listByProject(projectId) {
      const supabase = await createClient();
      return (
        await all((from, to) =>
          supabase
            .from("status_history")
            .select("*")
            .eq("project_id", projectId)
            .order("changed_on")
            .order("created_at")
            .range(from, to),
        )
      ).map(mapStatusHistory);
    },
  };

  const dailyTracking: Repositories["dailyTracking"] = {
    async validate({ workDate, workedProjectIds, completedProjectIds }) {
      const supabase = await createClient();
      const { data, error } = await supabase.rpc("validate_daily_tracking", {
        p_work_date: workDate,
        p_worked_project_ids: workedProjectIds,
        p_completed_project_ids: completedProjectIds,
      });
      throwOnError(error);
      if (!Array.isArray(data) || data.length !== 1) {
        throw new Error("Réponse de validation quotidienne invalide");
      }
      const row = asRow(data[0]);
      return {
        workedCount: Number(row.worked_count),
        completedCount: Number(row.completed_count),
      };
    },
  };

  const payments: Repositories["payments"] = {
    async listByProject(projectId) {
      const supabase = await createClient();
      return (
        await all((from, to) =>
          supabase
            .from("payments")
            .select("*")
            .eq("project_id", projectId)
            .order("occurred_on", { ascending: false })
            .order("id")
            .range(from, to),
        )
      ).map(mapPayment);
    },
    async list() {
      const supabase = await createClient();
      return (
        await all((from, to) =>
          supabase
            .from("payments")
            .select("*")
            .order("occurred_on", { ascending: false })
            .order("id")
            .range(from, to),
        )
      ).map(mapPayment);
    },
    async create(input) {
      const supabase = await createClient();
      return one(
        supabase
          .from("payments")
          .insert({
            project_id: input.projectId,
            kind: input.kind,
            amount: input.amount,
            fx_rate: input.fxRate,
            occurred_on: input.occurredOn,
            note: input.note,
          })
          .select("*")
          .single(),
        mapPayment,
      );
    },
    async update(id, input) {
      const supabase = await createClient();
      return one(
        supabase
          .from("payments")
          .update({
            project_id: input.projectId,
            kind: input.kind,
            amount: input.amount,
            fx_rate: input.fxRate,
            occurred_on: input.occurredOn,
            note: input.note,
          })
          .eq("id", id)
          .select("*")
          .single(),
        mapPayment,
      );
    },
    async remove(id) {
      const supabase = await createClient();
      const result = await supabase
        .from("payments")
        .delete()
        .eq("id", id)
        .select("id");
      throwOnError(result.error);
      if (!result.data?.length) throw new Error("Mouvement introuvable");
    },
  };

  const expenses: Repositories["expenses"] = {
    async list() {
      const supabase = await createClient();
      return (
        await all((from, to) =>
          supabase
            .from("expenses")
            .select("*")
            .order("incurred_on", { ascending: false })
            .order("id")
            .range(from, to),
        )
      ).map(mapExpense);
    },
    async listByProject(projectId) {
      const supabase = await createClient();
      return (
        await all((from, to) => {
          let page = supabase
            .from("expenses")
            .select("*")
            .order("incurred_on", { ascending: false })
            .order("id");
          page =
            projectId === null
              ? page.is("project_id", null)
              : page.eq("project_id", projectId);
          return page.range(from, to);
        })
      ).map(mapExpense);
    },
    async create(input) {
      const supabase = await createClient();
      return one(
        supabase
          .from("expenses")
          .insert({
            project_id: input.projectId,
            description: input.description,
            amount: input.amount,
            currency: input.currency,
            fx_rate: input.fxRate,
            incurred_on: input.incurredOn,
            recurring_rule_id: input.recurringRuleId,
          })
          .select("*")
          .single(),
        mapExpense,
      );
    },
    async update(id, input) {
      const supabase = await createClient();
      return one(
        supabase
          .from("expenses")
          .update({
            project_id: input.projectId,
            description: input.description,
            amount: input.amount,
            currency: input.currency,
            fx_rate: input.fxRate,
            incurred_on: input.incurredOn,
            recurring_rule_id: input.recurringRuleId,
          })
          .eq("id", id)
          .select("*")
          .single(),
        mapExpense,
      );
    },
    async remove(id) {
      const supabase = await createClient();
      const result = await supabase
        .from("expenses")
        .delete()
        .eq("id", id)
        .select("id");
      throwOnError(result.error);
      if (!result.data?.length) throw new Error("Dépense introuvable");
    },
  };

  const recurring: Repositories["recurring"] = {
    async listRules() {
      const supabase = await createClient();
      return (
        await all((from, to) =>
          supabase
            .from("recurring_rules")
            .select("*")
            .order("next_due_on")
            .order("id")
            .range(from, to),
        )
      ).map(mapRecurringRule);
    },
    async create(input) {
      const supabase = await createClient();
      return one(
        supabase
          .from("recurring_rules")
          .insert({
            kind: input.kind,
            project_id: input.projectId,
            description: input.description,
            amount: input.amount,
            currency: input.currency,
            cycle: input.cycle,
            next_due_on: input.nextDueOn,
            end_on: input.endOn,
            is_active: input.isActive,
          })
          .select("*")
          .single(),
        mapRecurringRule,
      );
    },
    async update(id, input) {
      const supabase = await createClient();
      return one(
        supabase
          .from("recurring_rules")
          .update({
            kind: input.kind,
            project_id: input.projectId,
            description: input.description,
            amount: input.amount,
            currency: input.currency,
            cycle: input.cycle,
            next_due_on: input.nextDueOn,
            end_on: input.endOn,
            is_active: input.isActive,
          })
          .eq("id", id)
          .select("*")
          .single(),
        mapRecurringRule,
      );
    },
    async listOccurrences(status?: RecurrenceStatus) {
      const supabase = await createClient();
      const { error: generationError } = await supabase.rpc(
        "generate_due_occurrences",
        { p_through_date: new Date().toISOString().slice(0, 10) },
      );
      throwOnError(generationError);
      return (
        await all((from, to) => {
          let query = supabase
            .from("recurring_occurrences")
            .select("*")
            .order("due_on")
            .order("id");
          if (status) query = query.eq("status", status);
          return query.range(from, to);
        })
      ).map(mapOccurrence);
    },
    async confirm(id, confirmedAmount, fxRate) {
      const supabase = await createClient();
      return one(
        supabase.rpc("confirm_recurring_occurrence", {
          p_occurrence_id: id,
          p_confirmed_amount: confirmedAmount,
          p_fx_rate: fxRate,
        }),
        mapOccurrence,
      );
    },
    async skip(id) {
      const supabase = await createClient();
      return one(
        supabase.rpc("skip_recurring_occurrence", {
          p_occurrence_id: id,
        }),
        mapOccurrence,
      );
    },
  };

  return {
    auth,
    categories,
    clients,
    templates,
    projects,
    workLogs,
    statusHistory,
    dailyTracking,
    payments,
    expenses,
    recurring,
  };
}
