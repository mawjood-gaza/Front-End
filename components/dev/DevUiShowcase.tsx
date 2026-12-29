"use client";

import { useState } from "react";
import {
  AlertIcon,
  BellIcon,
  BoxIcon,
  PlusIconPlaceholder,
  SearchIcon,
  StoreIcon,
} from "@/components/dev/DevShowcaseIcons";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { ConfirmDialog, Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { IconButton } from "@/components/ui/IconButton";
import { PasswordField } from "@/components/ui/PasswordField";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";
import { StatusBadge, type StatusBadgeVariant } from "@/components/ui/StatusBadge";
import {
  Table,
  TBody,
  TCell,
  THCell,
  THead,
  TRow,
} from "@/components/ui/Table";
import { TextField } from "@/components/ui/TextField";
import { Toaster, useToast } from "@/components/ui/Toast";

const ALL_STATUS_BADGES: StatusBadgeVariant[] = [
  "available",
  "outdated",
  "unconfirmed",
  "unavailable",
  "new",
  "interested",
  "pending",
  "approved",
  "rejected",
];

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-border-default bg-surface-default p-4 md:p-6">
      <h2 className="border-b border-border-subtle pb-3 text-h2 text-text-primary">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function DevUiShowcase() {
  const toast = useToast();
  const [textValue, setTextValue] = useState("شاحن سامسونج 45 واط");
  const [passwordValue, setPasswordValue] = useState("StrongPass123!");
  const [areaValue, setAreaValue] = useState("rimal");
  const [checkedA, setCheckedA] = useState(true);
  const [checkedB, setCheckedB] = useState(false);

  const [customDialogOpen, setCustomDialogOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [alertDialogOpen, setAlertDialogOpen] = useState(false);
  const [destructiveDialogOpen, setDestructiveDialogOpen] = useState(false);

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-background-primary text-text-primary">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border-subtle bg-background-primary px-4 md:px-6">
        <div className="min-w-0">
          <h1 className="truncate text-h2 text-text-primary">
            معاينة مكونات واجهة موجود
          </h1>
        </div>
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 pb-24 md:p-6">
        <Section title="الأزرار (Button & IconButton)">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">قارن العروض</Button>
            <Button variant="secondary">تأكيد التوفر</Button>
            <Button variant="outline">عرض التفاصيل</Button>
            <Button variant="text">عرض الكل</Button>
            <Button variant="destructive">حذف التنبيه</Button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" size="sm">
              حجم صغير
            </Button>
            <Button variant="primary" iconStart={<PlusIconPlaceholder />}>
              إضافة منتج
            </Button>
            <Button variant="outline" iconEnd={<StoreIcon />}>
              ملف المتجر
            </Button>
            <Button variant="primary" loading>
              جارٍ الحفظ
            </Button>
            <Button variant="secondary" loading>
              جارٍ التحديث
            </Button>
            <Button variant="primary" disabled>
              معطل
            </Button>
            <Button variant="outline" disabled>
              إطار معطل
            </Button>
            <Button variant="text" disabled>
              نص معطل
            </Button>
          </div>

          <Button variant="primary" fullWidth>
            زر بعرض كامل (مناسب للموبايل)
          </Button>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <IconButton aria-label="الإشعارات" icon={<BellIcon />} />
            <IconButton
              aria-label="بحث"
              variant="subtle"
              icon={<SearchIcon className="size-5" />}
            />
            <IconButton
              aria-label="إضافة"
              variant="primary"
              icon={<PlusIconPlaceholder />}
            />
            <IconButton
              aria-label="تنبيه"
              variant="destructive"
              icon={<AlertIcon className="size-5" />}
            />
            <IconButton
              aria-label="جارٍ التحميل"
              loading
              icon={<BellIcon />}
            />
            <IconButton
              aria-label="معطل"
              disabled
              icon={<BellIcon />}
            />
          </div>
        </Section>

        <Section title="حقول الإدخال (TextField, PasswordField, Select, Checkbox)">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextField
              label="اسم المنتج"
              placeholder="مثلًا: شاحن سامسونج"
              helperText="اكتب الاسم مثل ما هو على العلبة"
              required
            />
            <TextField
              label="اسم المنتج (مُعبأ)"
              value={textValue}
              onChange={(e) => setTextValue(e.target.value)}
              startIcon={<BoxIcon />}
            />
            <TextField
              label="اسم المنتج (خطأ)"
              value={textValue}
              onChange={(e) => setTextValue(e.target.value)}
              error="اكتب اسم المنتج عشان نقدر نبحث عنه"
            />
            <TextField
              label="حقل معطل"
              placeholder="غير متاح للتعديل"
              helperText="تم إقفال هذا الحقل"
              disabled
            />
            <PasswordField
              label="كلمة المرور"
              value={passwordValue}
              onChange={(e) => setPasswordValue(e.target.value)}
              helperText="استخدم 8 أحرف على الأقل"
              required
            />
            <PasswordField
              label="كلمة المرور (خطأ)"
              value="123"
              onChange={() => {}}
              error="كلمة المرور قصيرة جداً"
            />
            <Select
              label="المنطقة"
              value={areaValue}
              onChange={(e) => setAreaValue(e.target.value)}
              helperText="اختر منطقة المتجر"
              options={[
                { value: "rimal", label: "الرمال، غزة" },
                { value: "tal-al-hawa", label: "تل الهوى، غزة" },
                { value: "sheikh-radwan", label: "الشيخ رضوان، غزة" },
              ]}
            />
            <Select
              label="القسم (خطأ)"
              defaultValue=""
              placeholder="اختر القسم"
              error="يرجى اختيار القسم المناسب"
              options={[
                { value: "chargers", label: "شواحن وكوابل" },
                { value: "audio", label: "سماعات" },
              ]}
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <Checkbox
              label="تأكيد التوفر الفوري"
              description="إظهار المنتج للمستهلكين مباشرة بعد الحفظ"
              checked={checkedA}
              onChange={(e) => setCheckedA(e.target.checked)}
            />
            <Checkbox
              label="خيار غير محدد"
              checked={checkedB}
              onChange={(e) => setCheckedB(e.target.checked)}
            />
            <Checkbox label="خيار معطل" checked disabled onChange={() => {}} />
          </div>
        </Section>

        <Section title="شارات الحالة (StatusBadge)">
          <div className="flex flex-wrap items-center gap-2.5">
            {ALL_STATUS_BADGES.map((variant) => (
              <StatusBadge key={variant} variant={variant} />
            ))}
          </div>
        </Section>

        <Section title="النوافذ والحوارات (Dialog & ConfirmDialog)">
          <div className="flex flex-wrap gap-3">
            <Button variant="primary" onClick={() => setConfirmDialogOpen(true)}>
              حوار تأكيد
            </Button>
            <Button variant="secondary" onClick={() => setAlertDialogOpen(true)}>
              حوار تنبيه
            </Button>
            <Button
              variant="destructive"
              onClick={() => setDestructiveDialogOpen(true)}
            >
              حوار حذف
            </Button>
            <Button variant="outline" onClick={() => setCustomDialogOpen(true)}>
              نافذة مخصصة
            </Button>
          </div>

          <ConfirmDialog
            open={confirmDialogOpen}
            onClose={() => setConfirmDialogOpen(false)}
            onConfirm={() => {
              setConfirmDialogOpen(false);
              toast.success("تم حفظ التعديلات بنجاح.");
            }}
            title="نحفظ التعديلات؟"
            description="التعديلات الجديدة بتظهر بحسابك مباشرة."
            confirmLabel="حفظ"
            cancelLabel="رجوع"
          />

          <ConfirmDialog
            open={alertDialogOpen}
            onClose={() => setAlertDialogOpen(false)}
            onConfirm={() => setAlertDialogOpen(false)}
            variant="alert"
            title="ما في اتصال بالإنترنت"
            description="بنعرض آخر بيانات محفوظة. حاول مرة ثانية لما يرجع الاتصال."
            confirmLabel="تمام"
          />

          <ConfirmDialog
            open={destructiveDialogOpen}
            onClose={() => setDestructiveDialogOpen(false)}
            onConfirm={() => {
              setDestructiveDialogOpen(false);
              toast.error("تم حذف التنبيه.");
            }}
            variant="destructive"
            title="نحذف التنبيه؟"
            description="ما رح يوصلك إشعار عن هالمنتج بعدها."
            confirmLabel="حذف التنبيه"
            cancelLabel="إلغاء"
          />

          <Dialog
            open={customDialogOpen}
            onClose={() => setCustomDialogOpen(false)}
            title="تحديث السعر"
            description="أدخل السعر الجديد بالشيكل."
            actions={
              <Button
                variant="primary"
                fullWidth
                onClick={() => setCustomDialogOpen(false)}
              >
                إغلاق
              </Button>
            }
          >
            <TextField label="السعر" placeholder="45" />
          </Dialog>
        </Section>

        <Section title="الإشعارات السريعة (Toast)">
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              onClick={() =>
                toast.success("تم حفظ السعر. وقت تأكيد التوفر ما تغيّر.")
              }
            >
              إشعار نجاح
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                toast.error("ما قدرنا نحفظ التغيير. القيمة القديمة لسه موجودة.")
              }
            >
              إشعار خطأ
            </Button>
            <Button
              variant="outline"
              onClick={() => toast.info("تمت إضافة طلب جديد للمراجعة.")}
            >
              إشعار معلومات
            </Button>
            <Button
              variant="text"
              onClick={() => {
                const id = toast.loading("جارٍ التحديث");
                window.setTimeout(() => toast.dismiss(id), 2500);
              }}
            >
              إشعار تحميل
            </Button>
          </div>
        </Section>

        <Section title="الجدول (Table Primitives)">
          <Table>
            <THead>
              <TRow>
                <THCell>المنتج</THCell>
                <THCell>التصنيف</THCell>
                <THCell>السعر</THCell>
                <THCell>الحالة</THCell>
                <THCell>آخر تحديث</THCell>
              </TRow>
            </THead>
            <TBody>
              <TRow>
                <TCell className="font-semibold whitespace-nowrap">
                  شاحن سامسونج 25 واط
                </TCell>
                <TCell className="whitespace-nowrap text-text-secondary">
                  شواحن وكوابل
                </TCell>
                <TCell className="whitespace-nowrap">120 شيكل</TCell>
                <TCell>
                  <StatusBadge variant="available" />
                </TCell>
                <TCell className="whitespace-nowrap text-text-secondary">
                  قبل 15 دقيقة
                </TCell>
              </TRow>
              <TRow>
                <TCell className="font-semibold whitespace-nowrap">
                  كابل شحن USB-C
                </TCell>
                <TCell className="whitespace-nowrap text-text-secondary">
                  شواحن وكوابل
                </TCell>
                <TCell className="whitespace-nowrap">25 شيكل</TCell>
                <TCell>
                  <StatusBadge variant="outdated" />
                </TCell>
                <TCell className="whitespace-nowrap text-text-secondary">
                  قبل 5 أيام
                </TCell>
              </TRow>
              <TRow>
                <TCell className="font-semibold whitespace-nowrap">
                  سماعات لاسلكية
                </TCell>
                <TCell className="whitespace-nowrap text-text-secondary">
                  سماعات
                </TCell>
                <TCell className="whitespace-nowrap">165 شيكل</TCell>
                <TCell>
                  <StatusBadge variant="unconfirmed" />
                </TCell>
                <TCell className="whitespace-nowrap text-text-secondary">
                  قبل 20 يوم
                </TCell>
              </TRow>
              <TRow>
                <TCell className="font-semibold whitespace-nowrap">
                  شاحن سامسونج 45 واط
                </TCell>
                <TCell className="whitespace-nowrap text-text-secondary">
                  شواحن وكوابل
                </TCell>
                <TCell className="whitespace-nowrap">150 شيكل</TCell>
                <TCell>
                  <StatusBadge variant="unavailable" />
                </TCell>
                <TCell className="whitespace-nowrap text-text-secondary">
                  قبل يومين
                </TCell>
              </TRow>
            </TBody>
          </Table>
        </Section>

        <Section title="حالات الفراغ والأخطاء (EmptyState & ErrorState)">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-md border border-border-subtle">
              <EmptyState preset="empty" onAction={() => {}} />
            </div>
            <div className="rounded-md border border-border-subtle">
              <EmptyState preset="no-results" onAction={() => {}} />
            </div>
            <div className="rounded-md border border-border-subtle">
              <ErrorState preset="offline" onRetry={() => {}} />
            </div>
            <div className="rounded-md border border-border-subtle">
              <ErrorState preset="500" onRetry={() => {}} />
            </div>
            <div className="rounded-md border border-border-subtle">
              <ErrorState preset="404" />
            </div>
            <div className="rounded-md border border-border-subtle">
              <ErrorState preset="403" />
            </div>
            <div className="rounded-md border border-border-subtle md:col-span-2">
              <ErrorState preset="session-expired" />
            </div>
          </div>
        </Section>

        <Section title="مؤشرات التحميل (Skeleton & Spinner)">
          <div className="flex flex-wrap items-center gap-4">
            <Spinner size="sm" />
            <Spinner size="md" />
            <Spinner size="lg" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton variant="circle" className="size-12 shrink-0" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton variant="text" className="w-1/2" />
              <Skeleton variant="text" className="w-3/4" />
            </div>
          </div>
          <Skeleton className="h-24 w-full" />
        </Section>
      </main>

      <Toaster />
    </div>
  );
}
