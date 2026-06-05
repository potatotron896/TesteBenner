import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

type View = "list" | "create" | "search";

type Contact = {
  id: number;
  name: string;
  email: string;
  phone: string;
};

type ContactFormData = {
  name: string;
  email: string;
  phone: string;
};

type FieldErrors = Partial<Record<keyof ContactFormData, string>>;

type ApiError = {
  status: number;
  message: string;
  fieldErrors?: FieldErrors;
};

const emptyForm: ContactFormData = {
  name: "",
  email: "",
  phone: ""
};

const phonePattern = /^\d{2}-\d{5}-\d{4}$/;
const fieldNameMap: Record<string, keyof ContactFormData> = {
  Name: "name",
  Email: "email",
  Phone: "phone",
  name: "name",
  email: "email",
  phone: "phone"
};

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "/api").replace(/\/$/, "");

async function parseApiError(response: Response): Promise<ApiError> {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const body = await response.json();
    const validationErrors = body.errors as Record<string, string[]> | undefined;

    if (validationErrors) {
      const fieldErrors: FieldErrors = {};

      Object.entries(validationErrors).forEach(([field, messages]) => {
        const mappedField = fieldNameMap[field];

        if (mappedField && messages.length > 0) {
          fieldErrors[mappedField] = messages[0];
        }
      });

      return {
        status: response.status,
        message: body.title ?? "Revise os campos destacados.",
        fieldErrors
      };
    }

    return {
      status: response.status,
      message: body.title ?? body.detail ?? "Nao foi possivel concluir a operacao."
    };
  }

  const text = await response.text();

  return {
    status: response.status,
    message: text || fallbackMessage(response.status)
  };
}

function fallbackMessage(status: number) {
  if (status === 404) {
    return "Contato nao encontrado.";
  }

  if (status === 409) {
    return "Telefone ou e-mail ja cadastrados para outro contato.";
  }

  if (status === 400) {
    return "Revise os dados informados.";
  }

  return "Ocorreu um erro inesperado. Tente novamente.";
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...init?.headers
      },
      ...init
    });
  } catch {
    throw {
      status: 0,
      message: "Nao foi possivel conectar com a API. Verifique se o backend esta em execucao."
    } satisfies ApiError;
  }

  if (!response.ok) {
    throw await parseApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return (await response.json()) as T;
  }

  return (await response.text()) as T;
}

function validateContactForm(data: ContactFormData): FieldErrors {
  const errors: FieldErrors = {};

  if (!data.name.trim()) {
    errors.name = "Informe o nome.";
  } else if (data.name.trim().length > 50) {
    errors.name = "Use no maximo 50 caracteres.";
  }

  if (!data.email.trim()) {
    errors.email = "Informe o e-mail.";
  } else if (data.email.trim().length > 120) {
    errors.email = "Use no maximo 120 caracteres.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    errors.email = "Informe um e-mail valido.";
  }

  if (!data.phone.trim()) {
    errors.phone = "Informe o telefone.";
  } else if (!phonePattern.test(data.phone.trim())) {
    errors.phone = "Use o formato XX-XXXXX-XXXX.";
  }

  return errors;
}

function normalizeContactForm(data: ContactFormData): ContactFormData {
  return {
    name: data.name.trim(),
    email: data.email.trim(),
    phone: data.phone.trim()
  };
}

export default function App() {
  const [view, setView] = useState<View>("list");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [searchResult, setSearchResult] = useState<Contact | null>(null);

  const loadContacts = useCallback(async () => {
    setLoadingContacts(true);
    setListError(null);

    try {
      const data = await request<Contact[]>("/contacts");
      setContacts(data);
    } catch (error) {
      setListError((error as ApiError).message);
    } finally {
      setLoadingContacts(false);
    }
  }, []);

  useEffect(() => {
    if (view === "list") {
      void loadContacts();
    }
  }, [loadContacts, view]);

  const openView = (nextView: View) => {
    setView(nextView);
    setNotice(null);
    setEditingContact(null);

    if (nextView !== "search") {
      setSearchResult(null);
    }
  };

  const handleCreated = async () => {
    setNotice("Contato cadastrado com sucesso.");
    setView("list");
    await loadContacts();
  };

  const handleUpdated = async (contact: Contact) => {
    setNotice("Contato atualizado com sucesso.");
    setEditingContact(null);
    setSearchResult((current) => (current?.id === contact.id ? contact : current));
    await loadContacts();
  };

  const handleDelete = async (contact: Contact) => {
    const confirmed = window.confirm(`Remover ${contact.name}?`);

    if (!confirmed) {
      return;
    }

    try {
      await request<string>(`/contacts/${contact.id}`, {
        method: "DELETE"
      });
      setNotice("Contato removido com sucesso.");
      setSearchResult((current) => (current?.id === contact.id ? null : current));
      await loadContacts();
    } catch (error) {
      const apiError = error as ApiError;
      setNotice(apiError.status === 404 ? "Esse contato nao existe mais." : apiError.message);
      await loadContacts();
    }
  };

  return (
    <main className="min-h-screen bg-[var(--bg)]">
      <header className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-sm font-medium text-[var(--muted)]">Agenda administrativa</p>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--ink)]">
              Gerenciador de contatos
            </h1>
          </div>

          <nav className="flex flex-wrap gap-2" aria-label="Navegacao principal">
            <NavButton active={view === "list"} onClick={() => openView("list")}>
              Contatos
            </NavButton>
            <NavButton active={view === "create"} onClick={() => openView("create")}>
              Novo contato
            </NavButton>
            <NavButton active={view === "search"} onClick={() => openView("search")}>
              Buscar
            </NavButton>
          </nav>
        </div>
      </header>

      <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        {notice ? <StatusMessage tone="success">{notice}</StatusMessage> : null}

        {editingContact ? (
          <ContactForm
            mode="edit"
            contact={editingContact}
            onCancel={() => setEditingContact(null)}
            onSuccess={handleUpdated}
          />
        ) : null}

        {!editingContact && view === "list" ? (
          <ContactList
            contacts={contacts}
            error={listError}
            loading={loadingContacts}
            onRetry={loadContacts}
            onEdit={setEditingContact}
            onDelete={handleDelete}
            onCreate={() => openView("create")}
          />
        ) : null}

        {!editingContact && view === "create" ? (
          <ContactForm mode="create" onSuccess={handleCreated} />
        ) : null}

        {!editingContact && view === "search" ? (
          <SearchContact
            result={searchResult}
            onResult={setSearchResult}
            onEdit={setEditingContact}
            onDelete={handleDelete}
          />
        ) : null}
      </section>
    </main>
  );
}

function NavButton({
  active,
  children,
  onClick
}: {
  active: boolean;
  children: string;
  onClick: () => void;
}) {
  return (
    <button
      className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
        active
          ? "bg-[var(--primary)] text-white"
          : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--surface)]"
      }`}
      type="button"
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function ContactList({
  contacts,
  error,
  loading,
  onRetry,
  onEdit,
  onDelete,
  onCreate
}: {
  contacts: Contact[];
  error: string | null;
  loading: boolean;
  onRetry: () => void;
  onEdit: (contact: Contact) => void;
  onDelete: (contact: Contact) => void;
  onCreate: () => void;
}) {
  return (
    <div className="space-y-5">
      <PageHeading
        title="Contatos"
        description="Consulte, edite e remova os contatos cadastrados na API."
        action={
          <button className="primary-button" type="button" onClick={onCreate}>
            Cadastrar contato
          </button>
        }
      />

      {error ? (
        <StatusMessage tone="error" action={<RetryButton onClick={onRetry} />}>
          {error}
        </StatusMessage>
      ) : null}

      {loading ? <ContactSkeleton /> : null}

      {!loading && !error && contacts.length === 0 ? (
        <EmptyState
          title="Nenhum contato cadastrado"
          description="Cadastre o primeiro contato para começar a manter a agenda."
          action={
            <button className="primary-button" type="button" onClick={onCreate}>
              Novo contato
            </button>
          }
        />
      ) : null}

      {!loading && contacts.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
          <div className="hidden grid-cols-[80px_1.2fr_1.4fr_1fr_180px] gap-4 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm font-semibold text-[var(--muted)] md:grid">
            <span>ID</span>
            <span>Nome</span>
            <span>E-mail</span>
            <span>Telefone</span>
            <span className="text-right">Acoes</span>
          </div>

          <div className="divide-y divide-[var(--border)]">
            {contacts.map((contact) => (
              <ContactRow
                key={contact.id}
                contact={contact}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ContactRow({
  contact,
  onEdit,
  onDelete
}: {
  contact: Contact;
  onEdit: (contact: Contact) => void;
  onDelete: (contact: Contact) => void;
}) {
  return (
    <article className="grid gap-3 px-4 py-4 md:grid-cols-[80px_1.2fr_1.4fr_1fr_180px] md:items-center md:gap-4">
      <span className="inline-flex w-fit rounded-full bg-[var(--surface-strong)] px-2.5 py-1 text-sm font-semibold text-[var(--ink)]">
        #{contact.id}
      </span>
      <div>
        <p className="font-semibold text-[var(--ink)]">{contact.name}</p>
        <p className="text-sm text-[var(--muted)] md:hidden">{contact.email}</p>
      </div>
      <p className="hidden min-w-0 break-words text-sm text-[var(--ink)] md:block">{contact.email}</p>
      <p className="text-sm font-medium text-[var(--ink)]">{contact.phone}</p>
      <div className="flex flex-wrap gap-2 md:justify-end">
        <button className="secondary-button" type="button" onClick={() => onEdit(contact)}>
          Editar
        </button>
        <button className="danger-button" type="button" onClick={() => onDelete(contact)}>
          Remover
        </button>
      </div>
    </article>
  );
}

function ContactForm({
  mode,
  contact,
  onSuccess,
  onCancel
}: {
  mode: "create" | "edit";
  contact?: Contact;
  onSuccess: (contact: Contact) => void | Promise<void>;
  onCancel?: () => void;
}) {
  const [data, setData] = useState<ContactFormData>(
    contact
      ? {
          name: contact.name,
          email: contact.email,
          phone: contact.phone
        }
      : emptyForm
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const title = mode === "create" ? "Novo contato" : `Editar contato #${contact?.id}`;
  const description =
    mode === "create"
      ? "Preencha os dados para cadastrar um contato na agenda."
      : "Atualize os campos necessarios. Pelo menos um campo precisa ser enviado.";

  const hasChanges = useMemo(() => {
    if (mode === "create" || !contact) {
      return true;
    }

    return data.name !== contact.name || data.email !== contact.email || data.phone !== contact.phone;
  }, [contact, data.email, data.name, data.phone, mode]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const normalized = normalizeContactForm(data);
    const errors = validateContactForm(normalized);

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    if (mode === "edit" && !hasChanges) {
      setFormError("Altere pelo menos um campo antes de salvar.");
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const savedContact =
        mode === "create"
          ? await request<Contact>("/contacts", {
              method: "POST",
              body: JSON.stringify(normalized)
            })
          : await request<Contact>(`/contacts/${contact?.id}`, {
              method: "PUT",
              body: JSON.stringify(buildUpdatePayload(normalized, contact))
            });

      if (mode === "create") {
        setData(emptyForm);
      }

      await onSuccess(savedContact);
    } catch (error) {
      const apiError = error as ApiError;
      setFormError(apiError.message);
      setFieldErrors(apiError.fieldErrors ?? {});
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="mx-auto max-w-2xl space-y-5" onSubmit={handleSubmit}>
      <PageHeading title={title} description={description} />

      {formError ? <StatusMessage tone="error">{formError}</StatusMessage> : null}

      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-5">
        <div className="grid gap-4">
          <TextField
            label="Nome"
            value={data.name}
            error={fieldErrors.name}
            maxLength={50}
            onChange={(value) => setData((current) => ({ ...current, name: value }))}
          />
          <TextField
            label="E-mail"
            value={data.email}
            error={fieldErrors.email}
            maxLength={120}
            inputMode="email"
            onChange={(value) => setData((current) => ({ ...current, email: value }))}
          />
          <TextField
            label="Telefone"
            value={data.phone}
            error={fieldErrors.phone}
            placeholder="11-99999-9999"
            inputMode="tel"
            onChange={(value) => setData((current) => ({ ...current, phone: value }))}
          />
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button className="primary-button" type="submit" disabled={submitting}>
            {submitting ? "Salvando..." : mode === "create" ? "Cadastrar contato" : "Salvar alteracoes"}
          </button>
          {onCancel ? (
            <button className="secondary-button" type="button" onClick={onCancel}>
              Cancelar
            </button>
          ) : null}
        </div>
      </div>
    </form>
  );
}

function buildUpdatePayload(data: ContactFormData, contact?: Contact): Partial<ContactFormData> {
  if (!contact) {
    return data;
  }

  const payload: Partial<ContactFormData> = {};

  if (data.name !== contact.name) {
    payload.name = data.name;
  }

  if (data.email !== contact.email) {
    payload.email = data.email;
  }

  if (data.phone !== contact.phone) {
    payload.phone = data.phone;
  }

  return payload;
}

function SearchContact({
  result,
  onResult,
  onEdit,
  onDelete
}: {
  result: Contact | null;
  onResult: (contact: Contact | null) => void;
  onEdit: (contact: Contact) => void;
  onDelete: (contact: Contact) => void;
}) {
  const [contactId, setContactId] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    onResult(null);

    const id = Number(contactId);

    if (!Number.isInteger(id) || id <= 0) {
      setMessage("Informe um ID numerico maior que zero.");
      return;
    }

    setLoading(true);

    try {
      const contact = await request<Contact>(`/contacts/${id}`);
      onResult(contact);
    } catch (error) {
      const apiError = error as ApiError;
      setMessage(apiError.status === 404 ? "Nenhum contato encontrado para esse ID." : apiError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeading
        title="Buscar contato"
        description="Informe o ID para consultar um contato especifico."
      />

      <form className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-5" onSubmit={handleSubmit}>
        <TextField
          label="ID do contato"
          value={contactId}
          error={message && !result ? message : undefined}
          inputMode="numeric"
          onChange={setContactId}
        />
        <button className="primary-button mt-5" type="submit" disabled={loading}>
          {loading ? "Buscando..." : "Buscar contato"}
        </button>
      </form>

      {result ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <span className="inline-flex rounded-full bg-[var(--surface-strong)] px-2.5 py-1 text-sm font-semibold">
                ID #{result.id}
              </span>
              <h2 className="mt-3 text-xl font-semibold tracking-[-0.01em]">{result.name}</h2>
              <p className="mt-1 break-words text-[var(--muted)]">{result.email}</p>
              <p className="mt-2 font-medium">{result.phone}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="secondary-button" type="button" onClick={() => onEdit(result)}>
                Editar
              </button>
              <button className="danger-button" type="button" onClick={() => onDelete(result)}>
                Remover
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function TextField({
  label,
  value,
  error,
  onChange,
  placeholder,
  inputMode,
  maxLength
}: {
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  inputMode?: "email" | "numeric" | "tel";
  maxLength?: number;
}) {
  const inputId = label.toLowerCase().replace(/\s+/g, "-");

  return (
    <label className="grid gap-2" htmlFor={inputId}>
      <span className="text-sm font-semibold text-[var(--ink)]">{label}</span>
      <input
        id={inputId}
        className={`rounded-lg border bg-[var(--bg)] px-3 py-2.5 text-[var(--ink)] transition placeholder:text-[var(--muted)] ${
          error
            ? "border-[var(--danger)]"
            : "border-[var(--border)] hover:border-[var(--primary)]"
        }`}
        value={value}
        maxLength={maxLength}
        inputMode={inputMode}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? "true" : "false"}
      />
      {error ? <span className="text-sm font-medium text-[var(--danger)]">{error}</span> : null}
    </label>
  );
}

function PageHeading({
  title,
  description,
  action
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--ink)]">{title}</h2>
        <p className="mt-1 max-w-2xl text-[var(--muted)]">{description}</p>
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}

function StatusMessage({
  tone,
  children,
  action
}: {
  tone: "success" | "error";
  children: ReactNode;
  action?: ReactNode;
}) {
  const toneClass =
    tone === "success"
      ? "border-[var(--success)] bg-[var(--success-soft)] text-[var(--ink)]"
      : "border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--ink)]";

  return (
    <div className={`mb-5 flex flex-col gap-3 rounded-lg border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${toneClass}`}>
      <p className="font-medium">{children}</p>
      {action}
    </div>
  );
}

function EmptyState({
  title,
  description,
  action
}: {
  title: string;
  description: string;
  action: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
      <h3 className="text-xl font-semibold text-[var(--ink)]">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-[var(--muted)]">{description}</p>
      <div className="mt-5">{action}</div>
    </div>
  );
}

function ContactSkeleton() {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
      <div className="grid gap-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="grid gap-3 rounded-lg bg-[var(--surface)] p-4 md:grid-cols-[80px_1.2fr_1.4fr_1fr_180px]">
            <SkeletonLine />
            <SkeletonLine />
            <SkeletonLine />
            <SkeletonLine />
            <SkeletonLine />
          </div>
        ))}
      </div>
    </div>
  );
}

function SkeletonLine() {
  return <span className="h-5 animate-pulse rounded bg-[var(--surface-strong)]" />;
}

function RetryButton({ onClick }: { onClick: () => void }) {
  return (
    <button className="secondary-button" type="button" onClick={onClick}>
      Tentar novamente
    </button>
  );
}
