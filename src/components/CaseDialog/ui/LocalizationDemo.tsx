import { featuredCase } from '@/content'
import { cn } from '@/utils/classNames'

import { useDemoStep } from '../hooks/useDemoStep'
import { localeAt } from '../utils/localeAt'

const DEMO_LOCALES = [
  { code: 'EN', lang: 'en', dir: 'ltr', title: 'Settings', button: 'Save', items: ['Profile', 'Language'] },
  { code: 'DE', lang: 'de', dir: 'ltr', title: 'Einstellungen', button: 'Speichern', items: ['Profil', 'Sprache'] },
  { code: 'AR', lang: 'ar', dir: 'rtl', title: 'الإعدادات', button: 'حفظ', items: ['الملف الشخصي', 'اللغة'] },
] as const

const LOCALES_SHIPPED = Number.parseInt(featuredCase('localization').metric, 10)

const DEMO_COUNT_STEP_MS = 85

type LocalizationDemoProps = { reduce: boolean }

export const LocalizationDemo = ({ reduce }: LocalizationDemoProps) => {
  const shipped = useDemoStep(LOCALES_SHIPPED, DEMO_COUNT_STEP_MS, reduce)

  const locale = DEMO_LOCALES[localeAt(shipped, LOCALES_SHIPPED, DEMO_LOCALES.length)]

  return (
    <>
      <div className="flex items-center justify-between w-[min(100%,260px)]">
        <span className="flex gap-1">
          {DEMO_LOCALES.map(({ code }) => (
            <span key={code} className={cn('px-1.5 border-2 rounded-[4px]', code === locale.code && 'bg-demo-ink text-demo-paper')}>
              {code}
            </span>
          ))}
        </span>
        <span className="px-2 bg-demo-chip border-2 rounded-[4px]">{shipped} locales</span>
      </div>
      <div
        key={locale.code}
        lang={locale.lang}
        dir={locale.dir}
        className="grid gap-1.5 w-[min(100%,260px)] p-3 bg-demo-paper border-3 rounded-[8px] text-[.85rem]/[1.4] shadow-[4px_4px_0_var(--color-demo-ink)] rtl:shadow-[-4px_4px_0_var(--color-demo-ink)] animate-[appear_.24s_both]"
      >
        <span className="flex items-center justify-between gap-2">
          <strong>{locale.title}</strong>
          <span className="px-2 bg-demo-card border-2 rounded-[5px]">{locale.button}</span>
        </span>
        {locale.items.map((item) => (
          <span key={item} className="flex items-center gap-2 font-medium">
            <i className="size-1.5 bg-demo-ink" />
            {item}
          </span>
        ))}
      </div>
    </>
  )
}
