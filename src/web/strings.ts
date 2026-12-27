// Text that only exists in the browser build. Languages without an entry use English.
import { useI18n } from "@/contexts/I18nContext";

const en = {
	home: "Home",
	library: "Library",
	mainMenu: "Main menu",
	language: "Language",
	storedHere: "Stored on this computer",
	usedHere: "on this computer",
	storedHint: "Nothing is uploaded. Clearing this site's data in the browser deletes them.",
	heroTitle: "Record your screen",
	heroText: "Pick a tab, a window or the whole screen. When you stop, it opens in the editor.",
	record: "Record screen",
	openEditor: "Open editor",
	unsupported: "This browser cannot record the screen. Open OpenScreen in Chrome on a computer.",
	systemAudio: "System audio",
	systemAudioHint:
		'Also turn on "share audio" in the browser dialog. It works best when you share a Chrome tab.',
	microphone: "Microphone",
	webcam: "Webcam",
	recording: "Recording",
	paused: "Paused",
	stop: "Stop recording",
	pause: "Pause",
	resume: "Resume",
	discard: "Discard",
	recent: "Recent recordings",
	viewAll: "View all",
	emptyTitle: "No recordings yet",
	emptyText: "Record your screen and it will show up here, ready to edit.",
	search: "Search recordings",
	noResults: "No recordings match your search.",
	loadFailed: "Could not read your recordings. Reload the page to try again.",
	openFailed: "Could not open this recording.",
	changeFailed: "Could not save this change.",
	saveFailed: "This recording was not added to the library. Save the video before you leave.",
	openInEditor: "Open in editor",
	moreActions: "More actions",
	rename: "Rename",
	name: "Name",
	save: "Save",
	cancel: "Cancel",
	delete: "Delete",
	deleteTitle: "Delete this recording?",
	deleteText: "It will be removed from this computer. You cannot undo this.",
	backToHome: "Back to home",
	leaveText:
		"The original recording stays as it is. Your edits are not kept, so save the video first if you need them.",
};

export type WebStrings = typeof en;

const ptBR: WebStrings = {
	home: "Início",
	library: "Biblioteca",
	mainMenu: "Menu principal",
	language: "Idioma",
	storedHere: "Salvo neste computador",
	usedHere: "neste computador",
	storedHint: "Nada é enviado. Limpar os dados deste site no navegador apaga as gravações.",
	heroTitle: "Grave sua tela",
	heroText: "Escolha uma aba, uma janela ou a tela inteira. Ao parar, a gravação abre no editor.",
	record: "Gravar tela",
	openEditor: "Abrir editor",
	unsupported: "Este navegador não grava a tela. Abra o OpenScreen no Chrome em um computador.",
	systemAudio: "Áudio do sistema",
	systemAudioHint:
		'Ative também "compartilhar áudio" na janela do navegador. Funciona melhor ao compartilhar uma aba do Chrome.',
	microphone: "Microfone",
	webcam: "Webcam",
	recording: "Gravando",
	paused: "Pausado",
	stop: "Parar gravação",
	pause: "Pausar",
	resume: "Continuar",
	discard: "Descartar",
	recent: "Gravações recentes",
	viewAll: "Ver todas",
	emptyTitle: "Nenhuma gravação ainda",
	emptyText: "Grave sua tela e ela aparece aqui, pronta para editar.",
	search: "Buscar gravações",
	noResults: "Nenhuma gravação corresponde à busca.",
	loadFailed: "Não foi possível ler suas gravações. Recarregue a página para tentar de novo.",
	openFailed: "Não foi possível abrir esta gravação.",
	changeFailed: "Não foi possível salvar esta alteração.",
	saveFailed: "Esta gravação não entrou na biblioteca. Salve o vídeo antes de sair.",
	openInEditor: "Abrir no editor",
	moreActions: "Mais ações",
	rename: "Renomear",
	name: "Nome",
	save: "Salvar",
	cancel: "Cancelar",
	delete: "Excluir",
	deleteTitle: "Excluir esta gravação?",
	deleteText: "Ela será removida deste computador. Não dá para desfazer.",
	backToHome: "Voltar ao início",
	leaveText:
		"A gravação original continua como está. As edições não ficam guardadas: se precisar delas, salve o vídeo antes.",
};

export function webStrings(locale: string): WebStrings {
	return locale === "pt-BR" ? ptBR : en;
}

export function useWebStrings(): WebStrings {
	return webStrings(useI18n().locale);
}
