"use client";

import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Clock,
  Receipt,
  Settings as SettingsIcon,
  Tags,
  Users,
} from "lucide-react";
import { createStarterServices } from "@/lib/actions";
import { Card } from "./ui";
import { useApp } from "./context";

/**
 * Shown on the dashboard until there is something to report. An empty
 * dashboard full of zeroes tells you nothing; this tells you what to do first.
 */
export function Welcome({
  hasBusinessDetails,
  hasServices,
}: {
  hasBusinessDetails: boolean;
  hasServices: boolean;
}) {
  const app = useApp();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-5">
      <Card className="relative overflow-hidden">
        <div className="relative">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
            Welcome to your business OS
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">
            This is a fresh, empty database — everything in it will be yours. The
            dashboard fills in as you go: revenue and profit once you record
            payments and expenses, hours once you track time, and warnings about
            overdue invoices and slipping deadlines once there is work to warn you
            about.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/guide" className="btn btn-primary">
              <BookOpen size={15} /> Read the guide
            </Link>
            <Link href="/settings" className="btn btn-subtle">
              <SettingsIcon size={15} /> Set up your business
            </Link>
          </div>
        </div>
      </Card>

      <div>
        <h2 className="section-title mb-2">Start here</h2>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <Step
            icon={SettingsIcon}
            step={1}
            title="Your business details"
            body="Name, address, tax number, logo, hourly rate and tax rate. These go on every invoice and quote."
            done={hasBusinessDetails}
            action={
              <Link href="/settings" className="btn btn-subtle btn-sm">
                Open settings <ArrowRight size={13} />
              </Link>
            }
          />
          <Step
            icon={Tags}
            step={2}
            title="Your rate card"
            body="The services you sell and what they cost. Picking one on a quote or project fills in the price."
            done={hasServices}
            action={
              <div className="flex flex-wrap gap-1.5">
                <Link href="/services" className="btn btn-subtle btn-sm">
                  Add services
                </Link>
                {!hasServices && (
                  <button
                    className="btn btn-ghost btn-sm"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        await createStarterServices();
                        router.refresh();
                      })
                    }
                  >
                    Use a starter set
                  </button>
                )}
              </div>
            }
          />
          <Step
            icon={Users}
            step={3}
            title="Your first client"
            body="A name is all that's required. Someone who hasn't hired you yet goes under Leads instead."
            action={
              <div className="flex flex-wrap gap-1.5">
                <button
                  className="btn btn-subtle btn-sm"
                  onClick={() => app.openEntity("client")}
                >
                  New client
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => app.openEntity("lead")}
                >
                  New lead
                </button>
              </div>
            }
          />
          <Step
            icon={Briefcase}
            step={4}
            title="A project to work on"
            body="Choose hourly or fixed pricing and give it an hours estimate — that's what every budget number measures against."
            action={
              <button
                className="btn btn-subtle btn-sm"
                onClick={() => app.openEntity("project")}
              >
                New project
              </button>
            }
          />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Card>
          <Clock size={17} className="text-[var(--cyan)]" />
          <h3 className="mt-2 text-sm font-medium">Then track your time</h3>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Start a timer from the header while you work, or log it afterwards — the
            duration box understands <code className="text-xs">2h 30m</code>,{" "}
            <code className="text-xs">2.5</code> and <code className="text-xs">2:30</code>.
          </p>
        </Card>
        <Card>
          <Receipt size={17} className="text-[var(--accent-text)]" />
          <h3 className="mt-2 text-sm font-medium">Invoice without retyping</h3>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            A project turns its uninvoiced hours into invoice line items in one
            click, then Print / PDF gives you a document to email.
          </p>
        </Card>
        <Card>
          <BookOpen size={17} className="text-[var(--violet)]" />
          <h3 className="mt-2 text-sm font-medium">Everything else</h3>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            The <Link href="/guide" className="text-[var(--accent-text)] hover:underline">guide</Link>{" "}
            covers every module, the everyday workflows, and exactly how each number
            is calculated.
          </p>
        </Card>
      </div>
    </div>
  );
}

function Step({
  icon: Icon,
  step,
  title,
  body,
  action,
  done,
}: {
  icon: typeof Users;
  step: number;
  title: string;
  body: string;
  action: React.ReactNode;
  done?: boolean;
}) {
  return (
    <Card className="flex flex-col">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)]">
          <Icon size={15} className="text-[var(--accent-text)]" />
        </span>
        <span className="text-[0.65rem] font-semibold uppercase tracking-wider text-[var(--text-faint)]">
          Step {step}
        </span>
        {done && (
          <span className="ml-auto text-[0.65rem] font-semibold text-[var(--green)]">
            Done
          </span>
        )}
      </div>
      <h3 className="mt-2 text-sm font-medium">{title}</h3>
      <p className="mt-1 flex-1 text-sm text-[var(--text-muted)]">{body}</p>
      <div className="mt-3">{action}</div>
    </Card>
  );
}
