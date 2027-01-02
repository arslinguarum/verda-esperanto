// Text for the optional account. Each language is complete on its own.
// In French, no-break spaces go before ? ! : ; and inside « ».
export const texts = {
  es: {
    title: "Tu cuenta",
    invite: "Guardar mi avance en una cuenta",
    intro:
      "Entra con Google para seguir el curso en cualquier dispositivo. Es opcional: sin cuenta puedes estudiar igual.",
    join: "El avance de este navegador se sumará al que ya tengas en tu cuenta.",
    short:
      "Guardamos tu avance, y Google nos da tu nombre, tu correo y tu foto de perfil. Si tienes menos de 16 años, pide permiso antes a tu madre, padre o tutor.",
    signIn: "Continuar con Google",
    signedIn: "Has entrado como",
    local: "Tu avance se guarda solo en este navegador.",
    connecting: "Conectando con tu cuenta…",
    saving: "Guardando en tu cuenta…",
    saved: "Guardado en tu cuenta a las",
    pending:
      "Sin conexión con tu cuenta. Tu avance está en este navegador y se enviará más tarde.",
    gone: "Esa cuenta se ha borrado. Tu avance sigue en este navegador.",
    syncNow: "Sincronizar ahora",
    signOut: "Cerrar sesión",
    signOutNote:
      "Al cerrar sesión, tu avance se queda en tu cuenta y se quita de este navegador.",
    unsaved:
      "No se ha podido guardar lo último, así que la sesión sigue abierta. Comprueba la conexión y vuelve a probar.",
    delete: "Borrar mi cuenta",
    deleteTitle: "¿Borrar tu cuenta?",
    deleteBody:
      "Se borrarán tu cuenta de Verda y el avance guardado en ella. No se puede deshacer. Este navegador conserva su copia, y tu cuenta de Google no cambia. Google te pedirá que confirmes quién eres.",
    deleteConfirm: "Borrar definitivamente",
    deleted: "Cuenta borrada. Tu avance sigue en este navegador.",
    cancel: "Cancelar",
    otherShort: "Este navegador tiene el avance de otra cuenta.",
    otherTitle: "Aquí hay avance de otra cuenta",
    otherBody:
      "Para no mezclarlos, no hemos sincronizado nada. Si continúas, el avance de este navegador se cambiará por el de tu cuenta. Puedes descargar antes una copia.",
    download: "Descargar una copia",
    replace: "Usar el avance de mi cuenta",
    blocked:
      "El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes y vuelve a probar.",
    mismatch: "Elige la misma cuenta de Google con la que has entrado.",
    failed: "No se ha podido conectar. Vuelve a probar en un momento.",
    privacy: "Privacidad: qué guardamos y dónde",
    notice: ({ owner, contact }) => [
      [
        "Qué guardamos",
        "Tu nombre, correo y foto de perfil de Google, y tu avance: lecciones, palabras, repasos, minutos de estudio por día y ajustes. Google registra además la dirección IP y el navegador al entrar, por seguridad.",
      ],
      [
        "Para qué",
        "Solo para guardar tu avance y llevarlo a tus dispositivos, porque tú lo pides. No hay publicidad ni análisis, y no vendemos ni cedemos tus datos.",
      ],
      [
        "Dónde",
        "En Firebase, un servicio de Google que trata los datos por encargo nuestro. El avance se guarda en la Unión Europea, y los datos de la cuenta, en Estados Unidos.",
      ],
      [
        "Quién puede verlo",
        "Otros alumnos no pueden ver tu avance. Quien administra Verda tiene acceso técnico a los datos.",
      ],
      [
        "Cuánto tiempo",
        "Hasta que borres la cuenta, algo que puedes hacer aquí cuando quieras. Google puede tardar hasta 180 días en eliminarla de sus copias de seguridad.",
      ],
      [
        "Tus derechos",
        `Responsable: ${owner}. Escribe a ${contact} para consultar, corregir, llevarte o borrar tus datos. También puedes reclamar ante la autoridad de protección de datos de tu país.`,
      ],
    ],
  },
  en: {
    title: "Your account",
    invite: "Save my progress to an account",
    intro:
      "Sign in with Google to continue the course on any device. It’s optional, and you can study just as well without an account.",
    join: "Progress in this browser will be added to any progress already in your account.",
    short:
      "We store your progress, and Google gives us your name, email address and profile photo. If you’re under 16, ask a parent or guardian first.",
    signIn: "Continue with Google",
    signedIn: "Signed in as",
    local: "Your progress is saved only in this browser.",
    connecting: "Connecting to your account…",
    saving: "Saving to your account…",
    saved: "Saved to your account at",
    pending:
      "Can’t reach your account. Your progress is in this browser and will be sent later.",
    gone: "That account was deleted. Your progress is still in this browser.",
    syncNow: "Sync now",
    signOut: "Sign out",
    signOutNote:
      "When you sign out, your progress stays in your account and is removed from this browser.",
    unsaved:
      "Your latest progress couldn’t be saved, so you’re still signed in. Check your connection and try again.",
    delete: "Delete my account",
    deleteTitle: "Delete your account?",
    deleteBody:
      "This deletes your Verda account and the progress saved in it. It can’t be undone. This browser keeps its copy, and your Google account doesn’t change. Google will ask you to confirm who you are.",
    deleteConfirm: "Delete permanently",
    deleted: "Account deleted. Your progress is still in this browser.",
    cancel: "Cancel",
    otherShort: "This browser has progress from another account.",
    otherTitle: "There’s progress from another account here",
    otherBody:
      "Nothing has been synced, so the two don’t get mixed. If you continue, the progress in this browser will be replaced with the progress in your account. You can download a copy first.",
    download: "Download a copy",
    replace: "Use my account’s progress",
    blocked:
      "Your browser blocked the Google window. Allow pop-ups and try again.",
    mismatch: "Choose the Google account you’re signed in with.",
    failed: "Couldn’t connect. Try again in a moment.",
    privacy: "Privacy: what we store and where",
    notice: ({ owner, contact }) => [
      [
        "What we store",
        "Your name, email address and profile photo from Google, and your progress: lessons, words, reviews, minutes studied per day and settings. For security, Google also records your IP address and browser when you sign in.",
      ],
      [
        "Why",
        "Only to save your progress and bring it to your devices, because you ask us to. There’s no advertising or analytics, and we don’t sell or share your data.",
      ],
      [
        "Where",
        "In Firebase, a Google service that processes the data on our behalf. Progress is stored in the European Union, and account details in the United States.",
      ],
      [
        "Who can see it",
        "Other learners can’t see your progress. Whoever runs Verda has technical access to the data.",
      ],
      [
        "For how long",
        "Until you delete the account, which you can do here at any time. Google may take up to 180 days to remove it from its backups.",
      ],
      [
        "Your rights",
        `Responsible for the data: ${owner}. Write to ${contact} to see, correct, take with you or delete your data. You can also complain to your country’s data protection authority.`,
      ],
    ],
  },
  fr: {
    title: "Votre compte",
    invite: "Enregistrer ma progression dans un compte",
    intro:
      "Connectez-vous avec Google pour suivre le cours sur tous vos appareils. C’est facultatif : vous pouvez étudier tout aussi bien sans compte.",
    join: "La progression de ce navigateur s’ajoutera à celle déjà présente dans votre compte.",
    short:
      "Nous enregistrons votre progression, et Google nous transmet votre nom, votre adresse e-mail et votre photo de profil. Si vous avez moins de 16 ans, demandez d’abord l’accord d’un parent ou de votre tuteur.",
    signIn: "Continuer avec Google",
    signedIn: "Compte connecté :",
    local: "Votre progression est enregistrée uniquement dans ce navigateur.",
    connecting: "Connexion à votre compte…",
    saving: "Enregistrement dans votre compte…",
    saved: "Enregistré dans votre compte à",
    pending:
      "Votre compte est injoignable. Votre progression est dans ce navigateur et sera envoyée plus tard.",
    gone: "Ce compte a été supprimé. Votre progression reste dans ce navigateur.",
    syncNow: "Synchroniser maintenant",
    signOut: "Se déconnecter",
    signOutNote:
      "À la déconnexion, votre progression reste dans votre compte et disparaît de ce navigateur.",
    unsaved:
      "Vos derniers progrès n’ont pas pu être enregistrés, vous restez donc connecté. Vérifiez la connexion et réessayez.",
    delete: "Supprimer mon compte",
    deleteTitle: "Supprimer votre compte ?",
    deleteBody:
      "Votre compte Verda et la progression qu’il contient seront supprimés. C’est irréversible. Ce navigateur garde sa copie, et votre compte Google ne change pas. Google vous demandera de confirmer votre identité.",
    deleteConfirm: "Supprimer définitivement",
    deleted: "Compte supprimé. Votre progression reste dans ce navigateur.",
    cancel: "Annuler",
    otherShort: "Ce navigateur contient la progression d’un autre compte.",
    otherTitle: "Il y a ici la progression d’un autre compte",
    otherBody:
      "Pour ne pas les mélanger, rien n’a été synchronisé. Si vous continuez, la progression de ce navigateur sera remplacée par celle de votre compte. Vous pouvez d’abord en télécharger une copie.",
    download: "Télécharger une copie",
    replace: "Utiliser la progression de mon compte",
    blocked:
      "Le navigateur a bloqué la fenêtre de Google. Autorisez les fenêtres pop-up et réessayez.",
    mismatch: "Choisissez le compte Google avec lequel vous êtes connecté.",
    failed: "Connexion impossible. Réessayez dans un instant.",
    privacy: "Confidentialité : ce que nous enregistrons et où",
    notice: ({ owner, contact }) => [
      [
        "Ce que nous enregistrons",
        "Votre nom, votre adresse e-mail et votre photo de profil Google, ainsi que votre progression : leçons, mots, révisions, minutes d’étude par jour et réglages. Par sécurité, Google note aussi l’adresse IP et le navigateur à la connexion.",
      ],
      [
        "Pourquoi",
        "Uniquement pour enregistrer votre progression et la retrouver sur vos appareils, à votre demande. Il n’y a ni publicité ni mesure d’audience, et nous ne vendons ni ne cédons vos données.",
      ],
      [
        "Où",
        "Dans Firebase, un service de Google qui traite les données pour notre compte. La progression est stockée dans l’Union européenne, et les données du compte aux États-Unis.",
      ],
      [
        "Qui peut la voir",
        "Les autres élèves ne peuvent pas voir votre progression. La personne qui administre Verda a un accès technique aux données.",
      ],
      [
        "Combien de temps",
        "Jusqu’à la suppression du compte, possible ici à tout moment. Google peut mettre jusqu’à 180 jours à l’effacer de ses sauvegardes.",
      ],
      [
        "Vos droits",
        `Responsable des données : ${owner}. Écrivez à ${contact} pour consulter, corriger, récupérer ou supprimer vos données. Vous pouvez aussi adresser une réclamation à l’autorité de protection des données de votre pays.`,
      ],
    ],
  },
  ru: {
    title: "Ваш аккаунт",
    invite: "Сохранять прогресс в аккаунте",
    intro:
      "Войдите через Google, чтобы продолжать курс на любом устройстве. Это необязательно: заниматься можно и без аккаунта.",
    join: "Прогресс из этого браузера добавится к тому, что уже есть в аккаунте.",
    short:
      "Мы храним ваш прогресс, а Google передаёт нам ваше имя, адрес почты и фото профиля. Если вам меньше 16 лет, сначала спросите разрешения у родителей или опекуна.",
    signIn: "Продолжить с Google",
    signedIn: "Вы вошли как",
    local: "Прогресс сохраняется только в этом браузере.",
    connecting: "Подключаемся к аккаунту…",
    saving: "Сохраняем в аккаунт…",
    saved: "Сохранено в аккаунте в",
    pending:
      "Нет связи с аккаунтом. Прогресс сохранён в этом браузере и отправится позже.",
    gone: "Этот аккаунт удалён. Прогресс остался в этом браузере.",
    syncNow: "Синхронизировать",
    signOut: "Выйти",
    signOutNote:
      "После выхода прогресс останется в аккаунте и исчезнет из этого браузера.",
    unsaved:
      "Не удалось сохранить последние изменения, поэтому вы не вышли из аккаунта. Проверьте соединение и попробуйте ещё раз.",
    delete: "Удалить аккаунт",
    deleteTitle: "Удалить аккаунт?",
    deleteBody:
      "Будут удалены ваш аккаунт Verda и сохранённый в нём прогресс. Отменить это нельзя. В этом браузере останется копия, а ваш аккаунт Google не изменится. Google попросит подтвердить, что это вы.",
    deleteConfirm: "Удалить навсегда",
    deleted: "Аккаунт удалён. Прогресс остался в этом браузере.",
    cancel: "Отмена",
    otherShort: "В этом браузере прогресс из другого аккаунта.",
    otherTitle: "Здесь прогресс из другого аккаунта",
    otherBody:
      "Чтобы их не смешать, мы ничего не синхронизировали. Если продолжить, прогресс в этом браузере заменится прогрессом из вашего аккаунта. Сначала можно скачать копию.",
    download: "Скачать копию",
    replace: "Взять прогресс из моего аккаунта",
    blocked:
      "Браузер заблокировал окно Google. Разрешите всплывающие окна и попробуйте ещё раз.",
    mismatch: "Выберите тот аккаунт Google, через который вы вошли.",
    failed: "Не удалось подключиться. Попробуйте чуть позже.",
    privacy: "Конфиденциальность: что и где мы храним",
    notice: ({ owner, contact }) => [
      [
        "Что мы храним",
        "Ваше имя, адрес почты и фото профиля Google, а также прогресс: уроки, слова, повторения, минуты занятий по дням и настройки. В целях безопасности Google также записывает IP-адрес и браузер при входе.",
      ],
      [
        "Зачем",
        "Только чтобы сохранять прогресс и переносить его на ваши устройства по вашей просьбе. Здесь нет рекламы и аналитики, мы не продаём и не передаём ваши данные.",
      ],
      [
        "Где",
        "В Firebase, сервисе Google, который обрабатывает данные по нашему поручению. Прогресс хранится в Европейском союзе, а данные аккаунта — в США.",
      ],
      [
        "Кто это видит",
        "Другие ученики не видят ваш прогресс. У администратора Verda есть технический доступ к данным.",
      ],
      [
        "Как долго",
        "Пока вы не удалите аккаунт: это можно сделать здесь в любой момент. Удаление из резервных копий Google может занять до 180 дней.",
      ],
      [
        "Ваши права",
        `Ответственный за данные: ${owner}. Напишите на ${contact}, чтобы узнать, исправить, получить или удалить свои данные. Вы также можете обратиться в орган по защите данных вашей страны.`,
      ],
    ],
  },
};
