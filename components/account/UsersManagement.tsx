"use client";

import { useEffect, useRef, useState } from "react";
import { userService } from "@/services/user.service";
import { ApiError } from "@/services/api-client";
import { useSessionState } from "@/lib/session-state";
import { applySessionUser } from "@/lib/session";
import {
  assignableRoles,
  canChangeUserStatus,
  canEditUser,
} from "@/lib/user-permissions";
import type { Role, UserDetail, UserListItem } from "@/types/user.types";
import type { GlobalResponse } from "@/types/common.types";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import type { PlatformUser } from "@/lib/domain/types";
import {
  Badge,
  Button,
  Empty,
  Heading,
  Loading,
  Message,
  Modal,
  inputClass,
  useFeedback,
} from "@/components/ui/PlatformUI";

function errorText(error: unknown) {
  return error instanceof ApiError && error.reqId
    ? `${error.message} (ID: ${error.reqId})`
    : error instanceof Error
      ? error.message
      : "Permintaan belum berhasil.";
}

function LocalUsersTable({ organizerOnly }: { organizerOnly: boolean }) {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const fb = useFeedback();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [target, setTarget] = useState<PlatformUser | null>(null);
  const [reason, setReason] = useState("");

  if (!ready) return <Loading />;

  const rows = store.users.filter((u) => {
    const matchRole = !organizerOnly || u.role === "ORGANIZER";
    const matchStatus = !statusFilter || u.status === statusFilter;
    const matchSearch =
      !search.trim() ||
      `${u.name} ${u.email} ${u.role}`
        .toLowerCase()
        .includes(search.toLowerCase());
    return matchRole && matchStatus && matchSearch;
  });

  return (
    <div className="space-y-6">
      <Heading
        eyebrow={organizerOnly ? "Mitra Penyelenggara" : "Manajemen Akun"}
        title={organizerOnly ? "Promotor & Organizer" : "Daftar Pengguna"}
        description={
          organizerOnly
            ? "Kelola akun promotor resmi yang menyelenggarakan acara di Concert-Go."
            : "Pantau seluruh akun pengguna, peran akses, serta kelola status keaktifan akun."
        }
      />

      <Message feedback={fb.feedback} onClose={fb.clear} />

      <div className="grid gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-4 sm:grid-cols-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama, email, atau peran..."
          className={`${inputClass} sm:col-span-2`}
        />
        <select
          aria-label="Filter status akun"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={inputClass}
        >
          <option value="">Semua Status</option>
          <option value="active">Aktif</option>
          <option value="suspended">Disuspend</option>
        </select>
      </div>

      {rows.length === 0 ? (
        <Empty
          title="Tidak ada akun yang cocok"
          description="Ubah kata kunci pencarian atau reset filter status."
        />
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] shadow-xs">
          <table className="demo-table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Email</th>
                <th>Peran</th>
                <th>Status</th>
                <th>Tindakan</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td className="font-bold text-[var(--brown-espresso)]">
                    {u.name}
                  </td>
                  <td className="font-mono text-xs text-[var(--brown-cocoa)]">
                    {u.email}
                  </td>
                  <td>
                    <Badge tone="info">{u.role}</Badge>
                  </td>
                  <td>
                    <Badge tone={u.status === "active" ? "success" : "danger"}>
                      {u.status === "active" ? "Aktif" : "Disuspend"}
                    </Badge>
                  </td>
                  <td>
                    <Button
                      tone={u.status === "active" ? "danger" : "secondary"}
                      className="!min-h-8 !px-3 !text-xs"
                      onClick={() => {
                        setTarget(u);
                        setReason("");
                      }}
                    >
                      {u.status === "active" ? "Suspend" : "Aktifkan"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={
          target?.status === "active"
            ? `Suspend Akun: ${target.name}`
            : `Aktifkan Akun: ${target?.name || ""}`
        }
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!target) return;
            fb.clear();
            try {
              store.setUserStatus(target.id, reason);
              setTarget(null);
              fb.ok("Status akun berhasil diperbarui.");
            } catch (err) {
              fb.fail(err);
            }
          }}
        >
          <label className="block space-y-1.5 text-xs font-bold">
            <span>Alasan Perubahan Status (min. 5 karakter)</span>
            <input
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Tuliskan catatan audit..."
              className={inputClass}
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button tone="secondary" onClick={() => setTarget(null)}>
              Batal
            </Button>
            <Button
              type="submit"
              tone={target?.status === "active" ? "danger" : "primary"}
            >
              Simpan Status
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function UsersManagement({
  organizerOnly = false,
}: {
  organizerOnly?: boolean;
}) {
  const actor = useSessionState((state) => state.user);
  const mode = useSessionState((state) => state.mode);

  const [roles, setRoles] = useState<Role[]>([]);
  const [roleError, setRoleError] = useState("");
  const [rolesRevision, setRolesRevision] = useState(0);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState(organizerOnly ? "3" : "");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [rows, setRows] = useState<UserListItem[]>([]);
  const [pagination, setPagination] =
    useState<GlobalResponse<UserListItem[]>["pagination"]>();
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [revision, setRevision] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailRevision, setDetailRevision] = useState(0);
  const [name, setName] = useState("");
  const [newRole, setNewRole] = useState("");
  const [confirm, setConfirm] = useState<"edit" | "status" | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const busy = useRef(false);

  const isLocal = mode === "local";

  useEffect(() => {
    if (isLocal) return;
    const abort = new AbortController();
    setRoleError("");
    userService
      .roles(abort.signal)
      .then(setRoles)
      .catch((error) => {
        if (!abort.signal.aborted) setRoleError(errorText(error));
      });
    return () => abort.abort();
  }, [rolesRevision, isLocal]);

  useEffect(() => {
    if (isLocal) return;
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, isLocal]);

  useEffect(() => {
    if (isLocal) return;
    const abort = new AbortController();
    setLoading(true);
    setListError("");
    userService
      .list(
        {
          page,
          pageSize,
          search: query,
          roleId: role ? Number(role) : undefined,
          status,
        },
        abort.signal,
      )
      .then((response) => {
        if (abort.signal.aborted) return;
        if (page > 1 && response.data.length === 0) {
          setPage((value) => value - 1);
          return;
        }
        setRows(response.data);
        setPagination(response.pagination);
      })
      .catch((error) => {
        if (!abort.signal.aborted) {
          setRows([]);
          setPagination(null);
          setListError(errorText(error));
        }
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [query, role, status, page, pageSize, revision, isLocal]);

  useEffect(() => {
    if (isLocal || !selectedId) {
      setDetail(null);
      return;
    }
    const abort = new AbortController();
    setDetail(null);
    setDetailLoading(true);
    setDetailError("");
    setConfirm(null);
    userService
      .detail(selectedId, abort.signal)
      .then((result) => {
        if (abort.signal.aborted) return;
        setDetail(result);
        setName(result.name);
        setNewRole(result.roleId ? String(result.roleId) : "");
      })
      .catch((error) => {
        if (!abort.signal.aborted) setDetailError(errorText(error));
      })
      .finally(() => {
        if (!abort.signal.aborted) setDetailLoading(false);
      });
    return () => abort.abort();
  }, [selectedId, detailRevision, isLocal]);

  if (isLocal) {
    return <LocalUsersTable organizerOnly={organizerOnly} />;
  }

  const roleName = (id?: number | null) =>
    roles.find((item) => item.id === id)?.name ||
    (id ? `Role ${id}` : "Belum ditetapkan");

  function close() {
    if (!busy.current) {
      setSelectedId(null);
      setConfirm(null);
      setDetailError("");
    }
  }

  async function mutate() {
    if (busy.current || !detail || !actor || !confirm) return;
    const action = confirm;
    busy.current = true;
    setSaving(true);
    setDetailError("");
    setNotice("");
    try {
      const result =
        action === "edit"
          ? await userService.update(detail.id, {
              name: name.trim(),
              roleId: Number(newRole),
            })
          : await userService.setStatus(
              detail.id,
              detail.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
            );
      setDetail(result);
      setName(result.name);
      setNewRole(String(result.roleId || ""));
      setConfirm(null);
      if (result.id === actor.id)
        applySessionUser(await userService.getProfile(), "backend");
      setNotice(
        action === "edit"
          ? "Perubahan akun berhasil disimpan."
          : "Status akun berhasil diperbarui.",
      );
      setRevision((value) => value + 1);
      setDetailRevision((value) => value + 1);
    } catch (error) {
      setDetailError(errorText(error));
      setConfirm(null);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  if (!actor) return null;
  const editable = detail && canEditUser(actor, detail);
  const statusAllowed = detail && canChangeUserStatus(actor, detail);
  const availableRoles = detail ? assignableRoles(actor, detail, roles) : [];

  return (
    <div className="space-y-6">
      <Heading
        eyebrow="Manajemen Akun"
        title={organizerOnly ? "Akun Organizer" : "Daftar Pengguna"}
        description="Kelola akun terdaftar, peran pengguna, dan status keaktifan secara terpusat."
      />

      {notice && (
        <Message
          feedback={{ kind: "success", text: notice }}
          onClose={() => setNotice("")}
        />
      )}
      {roleError && (
        <div className="space-y-2">
          <Message feedback={{ kind: "error", text: roleError }} />
          <Button
            tone="secondary"
            onClick={() => setRolesRevision((v) => v + 1)}
          >
            Muat Ulang Role
          </Button>
        </div>
      )}

      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-4 shadow-xs">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <label className="space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
            <span>Cari Pengguna</span>
            <input
              className={inputClass}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama atau email..."
            />
          </label>
          <label className="space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
            <span>Filter Role</span>
            <select
              aria-label="Filter role"
              className={inputClass}
              value={role}
              disabled={organizerOnly}
              onChange={(event) => {
                setRole(event.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua role</option>
              {roles.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
            <span>Filter Status</span>
            <select
              aria-label="Filter status"
              className={inputClass}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua status</option>
              <option value="ACTIVE">Aktif</option>
              <option value="SUSPENDED">Disuspend</option>
            </select>
          </label>
          <label className="space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
            <span>Per Halaman</span>
            <select
              aria-label="Jumlah per halaman"
              className={inputClass}
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
            >
              <option value="10">10</option>
              <option value="20">20</option>
            </select>
          </label>
        </div>
      </section>

      <section
        className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] shadow-xs"
        aria-busy={loading}
      >
        {loading ? (
          <div className="p-5">
            <Loading />
          </div>
        ) : listError ? (
          <div className="space-y-3 p-5">
            <Message feedback={{ kind: "error", text: listError }} />
            <Button onClick={() => setRevision((v) => v + 1)}>Coba Lagi</Button>
          </div>
        ) : rows.length === 0 ? (
          <Empty
            title="Tidak ada pengguna ditemukan"
            description="Coba ubah filter pencarian Anda."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="demo-table">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Tindakan</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id}>
                    <td className="font-semibold">{item.name}</td>
                    <td className="break-all font-mono text-xs">{item.email}</td>
                    <td>{roleName(item.roleId)}</td>
                    <td>
                      <Badge
                        tone={item.status === "ACTIVE" ? "success" : "danger"}
                      >
                        {item.status === "ACTIVE" ? "Aktif" : "Disuspend"}
                      </Badge>
                    </td>
                    <td>
                      <Button
                        tone="secondary"
                        className="!min-h-8 !px-3 !text-xs"
                        onClick={() => {
                          setNotice("");
                          setSelectedId(item.id);
                        }}
                      >
                        Lihat Detail
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && !listError && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] p-4">
            <p role="status" className="text-xs text-[var(--brown-mocha)]">
              Halaman {pagination?.currentPage || page} dari{" "}
              {pagination?.totalPage || 1} ·{" "}
              {pagination?.totalRecords ?? rows.length} pengguna
            </p>
            <div className="flex gap-2">
              <Button
                tone="secondary"
                disabled={!pagination?.prevPage}
                onClick={() => setPage(pagination?.prevPage || 1)}
              >
                Sebelumnya
              </Button>
              <Button
                tone="secondary"
                disabled={!pagination?.nextPage}
                onClick={() => setPage(pagination?.nextPage || page)}
              >
                Berikutnya
              </Button>
            </div>
          </div>
        )}
      </section>

      <Modal open={selectedId !== null} title="Detail Pengguna" onClose={close}>
        {detailLoading && <Loading />}
        {detailError && (
          <Message feedback={{ kind: "error", text: detailError }} />
        )}
        {detail && (
          <div className="space-y-5">
            <dl className="space-y-2 break-words text-sm">
              <div>
                <dt className="text-xs font-bold text-[var(--brown-mocha)]">
                  Email
                </dt>
                <dd>{detail.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-[var(--brown-mocha)]">
                  Status
                </dt>
                <dd>
                  <Badge
                    tone={detail.status === "ACTIVE" ? "success" : "danger"}
                  >
                    {detail.status}
                  </Badge>
                </dd>
              </div>
            </dl>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (name.trim().length < 2 || !newRole) {
                  setDetailError("Isi nama 2–100 karakter dan pilih role.");
                  return;
                }
                setDetailError("");
                setConfirm("edit");
              }}
            >
              <fieldset
                disabled={!editable || saving || confirm !== null}
                className="space-y-4"
              >
                <label className="block space-y-1 text-xs font-bold">
                  <span>Nama Lengkap</span>
                  <input
                    className={inputClass}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                  />
                </label>
                <label className="block space-y-1 text-xs font-bold">
                  <span>Role Akun</span>
                  <select
                    aria-label="Role akun"
                    className={inputClass}
                    value={newRole}
                    onChange={(event) => setNewRole(event.target.value)}
                    required
                  >
                    <option value="">Pilih role</option>
                    {availableRoles.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                {editable && (
                  <Button type="submit" disabled={saving}>
                    Simpan Perubahan
                  </Button>
                )}
              </fieldset>
            </form>
            {statusAllowed && (
              <Button
                tone={detail.status === "ACTIVE" ? "danger" : "secondary"}
                disabled={saving || confirm !== null}
                onClick={() => {
                  setDetailError("");
                  setConfirm("status");
                }}
              >
                {detail.status === "ACTIVE" ? "Suspend Akun" : "Aktifkan Akun"}
              </Button>
            )}
            {confirm && (
              <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)] p-4">
                <h3 className="font-bold">Konfirmasi Perubahan Akun</h3>
                <p className="text-sm">
                  {confirm === "edit"
                    ? `Simpan perubahan untuk ${detail.email}?`
                    : `${detail.status === "ACTIVE" ? "Suspend" : "Aktifkan"} akun ${detail.email}?`}
                </p>
                <div className="flex gap-2">
                  <Button disabled={saving} onClick={() => void mutate()}>
                    {saving ? "Menyimpan..." : "Ya, Simpan"}
                  </Button>
                  <Button
                    tone="secondary"
                    disabled={saving}
                    onClick={() => setConfirm(null)}
                  >
                    Batal
                  </Button>
                </div>
              </section>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
