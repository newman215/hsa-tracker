import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./components/ui/card";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { Textarea } from "./components/ui/textarea";
import { Badge } from "./components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./components/ui/dialog";
import { Checkbox } from "./components/ui/checkbox";
import {
  Camera,
  FileImage,
  FileText,
  Download,
  Plus,
  Search,
  Receipt,
  Trash2,
  Wallet,
  CheckCircle2,
  Clock3,
  Filter,
  Upload,
  XCircle,
  FolderOpen,
} from "lucide-react";
import { motion } from "framer-motion";

const STORAGE_KEY = "hsa-tracker-v1";

const categories = [
  "Medical",
  "Dental",
  "Vision",
  "Pharmacy",
  "Mental Health",
  "Chiropractic/PT",
  "Dependent Care",
  "Other",
];

const eligibleOptions = ["Eligible", "Unsure", "Not Eligible"];
const reimbursementOptions = ["Not Cashed In", "Already Cashed In"];

function currency(n) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(n || 0));
}

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function downloadTextFile(filename, content, type = "application/json") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function StatusBadge({ value }) {
  const styleMap = {
    Eligible: "bg-green-100 text-green-800 border-green-200",
    Unsure: "bg-amber-100 text-amber-800 border-amber-200",
    "Not Eligible": "bg-red-100 text-red-800 border-red-200",
    "Not Cashed In": "bg-blue-100 text-blue-800 border-blue-200",
    "Already Cashed In": "bg-slate-200 text-slate-800 border-slate-300",
  };
  return <Badge className={`${styleMap[value] || ""} border font-medium`}>{value}</Badge>;
}

function AttachmentPreview({ attachment }) {
  if (!attachment) return null;

  if (attachment.type?.includes("pdf")) {
    return (
      <a
        href={attachment.dataUrl}
        target="_blank"
        rel="noreferrer"
        className="flex items-center gap-2 rounded-xl border p-3 text-sm hover:bg-slate-50"
      >
        <FileText className="h-4 w-4" />
        <span className="truncate">{attachment.name}</span>
      </a>
    );
  }

  if (attachment.type?.startsWith("image/")) {
    return (
      <a href={attachment.dataUrl} target="_blank" rel="noreferrer" className="block">
        <img
          src={attachment.dataUrl}
          alt={attachment.name}
          className="h-32 w-full rounded-xl border object-cover"
        />
      </a>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-xl border p-3 text-sm">
      <FolderOpen className="h-4 w-4" />
      <span className="truncate">{attachment.name}</span>
    </div>
  );
}

function ExpenseCard({ expense, onDelete, onToggleReimbursed, onUpdate }) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="rounded-2xl shadow-sm">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="truncate text-base font-semibold">{expense.merchant || "Untitled Expense"}</h3>
                <StatusBadge value={expense.eligibility} />
                <StatusBadge value={expense.reimbursementStatus} />
              </div>
              <div className="mt-1 text-sm text-slate-600">
                {expense.date || "No date"} • {expense.category} • {currency(expense.amount)}
              </div>
              {expense.notes ? <p className="mt-2 text-sm text-slate-700">{expense.notes}</p> : null}
            </div>
            <div className="text-right">
              <div className="text-lg font-bold">{currency(expense.amount)}</div>
            </div>
          </div>

          {expense.attachment ? (
            <div className="mt-4">
              <AttachmentPreview attachment={expense.attachment} />
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={() =>
                onToggleReimbursed(
                  expense.id,
                  expense.reimbursementStatus === "Already Cashed In"
                    ? "Not Cashed In"
                    : "Already Cashed In"
                )
              }
            >
              {expense.reimbursementStatus === "Already Cashed In" ? (
                <Clock3 className="mr-2 h-4 w-4" />
              ) : (
                <CheckCircle2 className="mr-2 h-4 w-4" />
              )}
              {expense.reimbursementStatus === "Already Cashed In"
                ? "Mark Not Cashed In"
                : "Mark Cashed In"}
            </Button>

            <Select value={expense.eligibility} onValueChange={(v) => onUpdate(expense.id, { eligibility: v })}>
              <SelectTrigger className="w-[160px] rounded-xl">
                <SelectValue placeholder="Eligibility" />
              </SelectTrigger>
              <SelectContent>
                {eligibleOptions.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button variant="ghost" size="sm" className="rounded-xl text-red-600" onClick={() => onDelete(expense.id)}>
              <Trash2 className="mr-2 h-4 w-4" /> Delete
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function HsaExpenseTrackerApp() {
  const fileInputRef = useRef(null);
  const importInputRef = useRef(null);
  const [expenses, setExpenses] = useState([]);
  const [search, setSearch] = useState("");
  const [eligibilityFilter, setEligibilityFilter] = useState("All");
  const [reimbursementFilter, setReimbursementFilter] = useState("All");
  const [onlyWithAttachments, setOnlyWithAttachments] = useState(false);
  const [form, setForm] = useState({
    merchant: "",
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    category: "Medical",
    eligibility: "Eligible",
    reimbursementStatus: "Not Cashed In",
    notes: "",
    attachment: null,
  });

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        setExpenses(JSON.parse(raw));
      } catch (e) {
        console.error("Failed to parse saved expenses", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  }, [expenses]);

  const metrics = useMemo(() => {
    const eligible = expenses.filter((e) => e.eligibility === "Eligible");
    const notCashed = eligible.filter((e) => e.reimbursementStatus === "Not Cashed In");
    const cashed = eligible.filter((e) => e.reimbursementStatus === "Already Cashed In");

    return {
      totalCount: expenses.length,
      eligibleAmount: eligible.reduce((s, e) => s + Number(e.amount || 0), 0),
      notCashedAmount: notCashed.reduce((s, e) => s + Number(e.amount || 0), 0),
      cashedAmount: cashed.reduce((s, e) => s + Number(e.amount || 0), 0),
      notCashedCount: notCashed.length,
      cashedCount: cashed.length,
      unsureCount: expenses.filter((e) => e.eligibility === "Unsure").length,
    };
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    return [...expenses]
      .filter((e) => {
        const q = search.toLowerCase();
        const matchesSearch =
          !q ||
          [e.merchant, e.category, e.notes, e.date, e.amount]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(q);
        const matchesEligibility = eligibilityFilter === "All" || e.eligibility === eligibilityFilter;
        const matchesReimbursement =
          reimbursementFilter === "All" || e.reimbursementStatus === reimbursementFilter;
        const matchesAttachment = !onlyWithAttachments || !!e.attachment;
        return matchesSearch && matchesEligibility && matchesReimbursement && matchesAttachment;
      })
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  }, [expenses, search, eligibilityFilter, reimbursementFilter, onlyWithAttachments]);

  async function handleAttachment(file) {
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    setForm((f) => ({
      ...f,
      attachment: {
        name: file.name,
        type: file.type,
        size: file.size,
        dataUrl,
      },
    }));
  }

  function addExpense() {
    if (!form.amount) return;
    const next = {
      ...form,
      id: uid(),
      createdAt: new Date().toISOString(),
      amount: Number(form.amount),
    };
    setExpenses((prev) => [next, ...prev]);
    setForm({
      merchant: "",
      amount: "",
      date: new Date().toISOString().slice(0, 10),
      category: "Medical",
      eligibility: "Eligible",
      reimbursementStatus: "Not Cashed In",
      notes: "",
      attachment: null,
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function deleteExpense(id) {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }

  function toggleReimbursed(id, reimbursementStatus) {
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, reimbursementStatus } : e)));
  }

  function updateExpense(id, patch) {
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }

  function exportJson() {
    downloadTextFile("hsa-expenses.json", JSON.stringify(expenses, null, 2));
  }

  function exportCsv() {
    const rows = [
      [
        "merchant",
        "amount",
        "date",
        "category",
        "eligibility",
        "reimbursementStatus",
        "notes",
        "attachmentName",
      ],
      ...expenses.map((e) => [
        e.merchant,
        e.amount,
        e.date,
        e.category,
        e.eligibility,
        e.reimbursementStatus,
        (e.notes || "").replace(/\n/g, " "),
        e.attachment?.name || "",
      ]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(","))
      .join("\n");
    downloadTextFile("hsa-expenses.csv", csv, "text/csv;charset=utf-8;");
  }

  function triggerImport() {
    importInputRef.current?.click();
  }

  async function importJsonFile(file) {
    if (!file) return;
    const text = await file.text();
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) setExpenses(parsed);
    } catch (e) {
      console.error("Invalid import file", e);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium shadow-sm">
              <Receipt className="h-3.5 w-3.5" /> HSA Tracker
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">HSA Expense Tracker</h1>
            <p className="mt-2 max-w-2xl text-base text-slate-600">
              Save receipts from your phone camera, screenshots, or PDFs. Track what looks HSA-eligible, what has not been cashed in yet, and what you have already reimbursed yourself for.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="rounded-2xl" onClick={exportCsv}>
              <Download className="mr-2 h-4 w-4" /> Export CSV
            </Button>
            <Button variant="outline" className="rounded-2xl" onClick={exportJson}>
              <Download className="mr-2 h-4 w-4" /> Backup JSON
            </Button>
            <Button variant="outline" className="rounded-2xl" onClick={triggerImport}>
              <Upload className="mr-2 h-4 w-4" /> Import
            </Button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => importJsonFile(e.target.files?.[0])}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="rounded-2xl shadow-sm">
            <CardContent className="p-5">
              <div className="text-sm text-slate-500">Eligible expenses</div>
              <div className="mt-2 text-2xl font-bold">{currency(metrics.eligibleAmount)}</div>
              <div className="mt-1 text-xs text-slate-500">All expenses marked Eligible</div>
            </CardContent>
          </Card>
          <Card className="rounded-2xl shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-sm text-slate-500"><Wallet className="h-4 w-4" /> Not cashed in</div>
              <div className="mt-2 text-2xl font-bold">{currency(metrics.notCashedAmount)}</div>
              <div className="mt-1 text-xs text-slate-500">{metrics.notCashedCount} expense(s)</div>
            </CardContent>
          </Card>
          <Card className="rounded-2xl shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-sm text-slate-500"><CheckCircle2 className="h-4 w-4" /> Already cashed in</div>
              <div className="mt-2 text-2xl font-bold">{currency(metrics.cashedAmount)}</div>
              <div className="mt-1 text-xs text-slate-500">{metrics.cashedCount} expense(s)</div>
            </CardContent>
          </Card>
          <Card className="rounded-2xl shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-sm text-slate-500"><XCircle className="h-4 w-4" /> Needs review</div>
              <div className="mt-2 text-2xl font-bold">{metrics.unsureCount}</div>
              <div className="mt-1 text-xs text-slate-500">Marked Unsure</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="tracker" className="mt-6">
          <TabsList className="grid w-full grid-cols-2 rounded-2xl">
            <TabsTrigger value="tracker" className="rounded-2xl">Tracker</TabsTrigger>
            <TabsTrigger value="add" className="rounded-2xl">Add Expense</TabsTrigger>
          </TabsList>

          <TabsContent value="tracker" className="mt-4 space-y-4">
            <Card className="rounded-2xl shadow-sm">
              <CardContent className="p-4">
                <div className="grid gap-3 md:grid-cols-4">
                  <div className="relative md:col-span-2">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search merchant, amount, notes..."
                      className="rounded-xl pl-9"
                    />
                  </div>

                  <Select value={eligibilityFilter} onValueChange={setEligibilityFilter}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder="Eligibility" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All eligibility</SelectItem>
                      {eligibleOptions.map((opt) => (
                        <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={reimbursementFilter} onValueChange={setReimbursementFilter}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder="Reimbursement" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All reimbursement</SelectItem>
                      {reimbursementOptions.map((opt) => (
                        <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">
                  <Filter className="h-4 w-4" />
                  <div className="flex items-center gap-2">
                    <Checkbox id="attachments-only" checked={onlyWithAttachments} onCheckedChange={setOnlyWithAttachments} />
                    <Label htmlFor="attachments-only">Only show expenses with receipts attached</Label>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-3">
              {filteredExpenses.length ? (
                filteredExpenses.map((expense) => (
                  <ExpenseCard
                    key={expense.id}
                    expense={expense}
                    onDelete={deleteExpense}
                    onToggleReimbursed={toggleReimbursed}
                    onUpdate={updateExpense}
                  />
                ))
              ) : (
                <Card className="rounded-2xl border-dashed shadow-sm">
                  <CardContent className="flex flex-col items-center justify-center p-10 text-center">
                    <Receipt className="mb-3 h-10 w-10 text-slate-300" />
                    <h3 className="text-lg font-semibold">No expenses yet</h3>
                    <p className="mt-1 max-w-md text-sm text-slate-500">
                      Add your first HSA-related expense with a photo, screenshot, or PDF receipt.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="add" className="mt-4">
            <Card className="rounded-2xl shadow-sm">
              <CardHeader>
                <CardTitle className="text-xl">Add a new expense</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label>Merchant / Provider</Label>
                    <Input
                      className="mt-2 rounded-xl"
                      placeholder="CVS, dentist, pediatrician..."
                      value={form.merchant}
                      onChange={(e) => setForm({ ...form, merchant: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Amount</Label>
                    <Input
                      className="mt-2 rounded-xl"
                      type="number"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Date</Label>
                    <Input
                      className="mt-2 rounded-xl"
                      type="date"
                      value={form.date}
                      onChange={(e) => setForm({ ...form, date: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Category</Label>
                    <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                      <SelectTrigger className="mt-2 rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Eligibility</Label>
                    <Select value={form.eligibility} onValueChange={(v) => setForm({ ...form, eligibility: v })}>
                      <SelectTrigger className="mt-2 rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {eligibleOptions.map((opt) => (
                          <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Reimbursement status</Label>
                    <Select
                      value={form.reimbursementStatus}
                      onValueChange={(v) => setForm({ ...form, reimbursementStatus: v })}
                    >
                      <SelectTrigger className="mt-2 rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {reimbursementOptions.map((opt) => (
                          <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Notes</Label>
                  <Textarea
                    className="mt-2 min-h-[100px] rounded-xl"
                    placeholder="Anything you want to remember for taxes or reimbursement..."
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  />
                </div>

                <div className="rounded-2xl border border-dashed bg-slate-50 p-4">
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" className="rounded-xl" onClick={() => fileInputRef.current?.click()}>
                      <FileImage className="mr-2 h-4 w-4" /> Upload image / PDF
                    </Button>
                    <Button variant="outline" className="rounded-xl" onClick={() => fileInputRef.current?.click()}>
                      <Camera className="mr-2 h-4 w-4" /> Use phone camera
                    </Button>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => handleAttachment(e.target.files?.[0])}
                  />

                  <p className="mt-3 text-xs text-slate-500">
                    Works well for receipts, screenshots of Explanation of Benefits, pharmacy purchases, and PDF invoices.
                  </p>

                  {form.attachment ? (
                    <div className="mt-4 space-y-2">
                      <AttachmentPreview attachment={form.attachment} />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="rounded-xl text-red-600"
                        onClick={() => setForm({ ...form, attachment: null })}
                      >
                        <Trash2 className="mr-2 h-4 w-4" /> Remove attachment
                      </Button>
                    </div>
                  ) : null}
                </div>

                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="w-full rounded-2xl py-5 text-base font-semibold bg-slate-900 hover:bg-slate-800 text-white shadow-md">
                      <Plus className="mr-2 h-4 w-4" /> Save expense
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="rounded-2xl">
                    <DialogHeader>
                      <DialogTitle>Save this expense?</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 text-sm text-slate-600">
                      <div><strong>Merchant:</strong> {form.merchant || "—"}</div>
                      <div><strong>Amount:</strong> {form.amount ? currency(form.amount) : "—"}</div>
                      <div><strong>Date:</strong> {form.date || "—"}</div>
                      <div><strong>Eligibility:</strong> {form.eligibility}</div>
                      <div><strong>Status:</strong> {form.reimbursementStatus}</div>
                    </div>
                    <Button className="mt-2 rounded-xl" onClick={addExpense}>Confirm save</Button>
                  </DialogContent>
                </Dialog>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
