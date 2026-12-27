import { Languages } from "lucide-react";
import { useI18n } from "@/contexts/I18nContext";
import { getAvailableLocales, getLocaleName } from "@/i18n/loader";
import { useWebStrings } from "./strings";

const LOCALES = getAvailableLocales();

export function LanguageSelect({ className }: { className: string }) {
	const s = useWebStrings();
	const { locale, setLocale } = useI18n();
	return (
		<label
			className={`h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm text-white/65 focus-within:ring-2 focus-within:ring-[#4fd39a] hover:bg-white/[0.06] hover:text-white ${className}`}
		>
			<Languages size={17} className="shrink-0" aria-hidden />
			<select
				aria-label={s.language}
				value={locale}
				onChange={(event) => setLocale(event.target.value)}
				className="w-full cursor-pointer bg-transparent outline-none"
			>
				{LOCALES.map((item) => (
					<option key={item} value={item} className="bg-[#15171b] text-white">
						{getLocaleName(item)}
					</option>
				))}
			</select>
		</label>
	);
}
