/**
 * Русский текст служит ключом, рядом переводы: [узбекский, английский].
 * Слова в фигурных скобках подставляются при показе.
 */
export const dictionary = {
  // Общее
  Чат: ['Chat', 'Chat'],
  Назад: ['Orqaga', 'Back'],
  Закрыть: ['Yopish', 'Close'],
  Отмена: ['Bekor qilish', 'Cancel'],
  Сохранить: ['Saqlash', 'Save'],
  Удалить: ['O‘chirish', 'Delete'],
  Скачать: ['Yuklab olish', 'Download'],
  Повторить: ['Qayta urinish', 'Try again'],
  Отправить: ['Yuborish', 'Send'],
  'Подождите…': ['Kuting…', 'Please wait…'],
  Избранное: ['Saqlangan xabarlar', 'Saved Messages'],
  'Что-то пошло не так': ['Xatolik yuz berdi', 'Something went wrong'],

  // Вход
  Регистрация: ['Ro‘yxatdan o‘tish', 'Sign up'],
  'Вход в чат': ['Chatga kirish', 'Log in to Chat'],
  'Придумайте логин, по нему вас смогут найти другие': [
    'Login o‘ylab toping, boshqalar sizni shu orqali topadi',
    'Choose a username so other people can find you',
  ],
  'Введите логин и пароль, чтобы продолжить общение': [
    'Suhbatni davom ettirish uchun login va parolni kiriting',
    'Enter your username and password to continue',
  ],
  'Адрес сервера': ['Server manzili', 'Server address'],
  Имя: ['Ism', 'Name'],
  Логин: ['Login', 'Username'],
  Пароль: ['Parol', 'Password'],
  'Латинские буквы, цифры и _, от 3 символов': [
    'Lotin harflari, raqamlar va _, kamida 3 ta belgi',
    'Latin letters, digits and _, at least 3 characters',
  ],
  'Не короче 8 символов': ['Kamida 8 ta belgi', 'At least 8 characters'],
  'Показать пароль': ['Parolni ko‘rsatish', 'Show password'],
  Войти: ['Kirish', 'Log in'],
  'Создать аккаунт': ['Hisob yaratish', 'Create account'],
  'У меня уже есть аккаунт': ['Hisobim bor', 'I already have an account'],

  Email: ['Email', 'Email'],
  'Пришлём на него код': ['Unga kod yuboramiz', 'We will send a code to it'],
  'Проверьте почту': ['Pochtangizni tekshiring', 'Check your email'],
  'Мы отправили код на {email}': [
    '{email} manziliga kod yubordik',
    'We sent a code to {email}',
  ],
  'Почта на сервере не настроена. Код напечатан в его журнале': [
    'Serverda pochta sozlanmagan. Kod server jurnaliga yozildi',
    'Email is not set up on the server. The code is in its log',
  ],
  'Код из письма': ['Xatdagi kod', 'Code from the email'],
  Подтвердить: ['Tasdiqlash', 'Confirm'],
  'Отправить код ещё раз': ['Kodni qayta yuborish', 'Send the code again'],
  'Отправить ещё раз через {time}': [
    '{time} dan so‘ng qayta yuborish',
    'Send again in {time}',
  ],
  'Изменить данные': ['Ma’lumotlarni o‘zgartirish', 'Edit details'],

  // Боковая панель
  Меню: ['Menyu', 'Menu'],
  'Мой профиль': ['Mening profilim', 'My Profile'],
  'Папки с диалогами': ['Suhbat jildlari', 'Chat Folders'],
  Настройки: ['Sozlamalar', 'Settings'],
  'Ночной режим': ['Tungi rejim', 'Night Mode'],
  Выйти: ['Chiqish', 'Log out'],
  'Найти человека': ['Odam qidirish', 'Find people'],
  'Найти человека по имени или логину': [
    'Ism yoki login bo‘yicha qidirish',
    'Find people by name or username',
  ],
  'Ищем…': ['Qidirilmoqda…', 'Searching…'],
  'Никого не нашли': ['Hech kim topilmadi', 'No one found'],
  'По запросу «{query}» никого нет': [
    '“{query}” bo‘yicha hech kim yo‘q',
    'No results for “{query}”',
  ],
  'Здесь пока никого нет': ['Hozircha hech kim yo‘q', 'No one here yet'],
  'Когда кто-нибудь ещё создаст аккаунт, вы сможете ему написать': [
    'Yana kimdir hisob yaratsa, unga yoza olasiz',
    'When someone else creates an account, you can message them',
  ],
  'Найденные люди': ['Topilgan odamlar', 'People found'],
  'Кому написать': ['Kimga yozish mumkin', 'People to message'],
  Диалоги: ['Suhbatlar', 'Chats'],
  'Загружаем диалоги…': ['Suhbatlar yuklanmoqda…', 'Loading chats…'],
  'Вы: {text}': ['Siz: {text}', 'You: {text}'],
  'Сообщений пока нет': ['Hali xabar yo‘q', 'No messages yet'],
  'печатает…': ['yozmoqda…', 'typing…'],
  'Непрочитанных: {count}': ['O‘qilmagan: {count}', 'Unread: {count}'],
  'Нет связи, переподключаемся…': [
    'Aloqa yo‘q, qayta ulanmoqda…',
    'No connection, reconnecting…',
  ],

  // Папки
  Папки: ['Jildlar', 'Folders'],
  Папка: ['Jild', 'Folder'],
  Все: ['Barchasi', 'All'],
  'С непрочитанными: {count}': [
    'O‘qilmagan suhbatlar: {count}',
    'Unread chats: {count}',
  ],
  'В папке пусто': ['Jild bo‘sh', 'This folder is empty'],
  'Нажмите на диалог правой кнопкой и выберите «Добавить в папку»': [
    'Suhbat ustida o‘ng tugmani bosing va “Jildga qo‘shish”ni tanlang',
    'Right-click a chat and choose “Add to Folder”',
  ],
  'Нажмите на диалог и удерживайте, затем выберите «Добавить в папку»': [
    'Suhbatni bosib turing, so‘ng «Jildga qo‘shish»ni tanlang',
    'Press and hold a chat, then choose “Add to Folder”',
  ],
  'Разложите диалоги по папкам, например «Работа» и «Семья». Папки появятся рядом со списком, видите их только вы.':
    [
      'Suhbatlarni jildlarga ajrating, masalan “Ish” va “Oila”. Jildlar ro‘yxat yonida ko‘rinadi, ularni faqat siz ko‘rasiz.',
      'Sort your chats into folders, such as “Work” and “Family”. Folders appear next to the list, and only you can see them.',
    ],
  'Новая папка': ['Yangi jild', 'New Folder'],
  Название: ['Nomi', 'Folder name'],
  'Диалоги в папке': ['Jilddagi suhbatlar', 'Chats in this folder'],
  'Диалогов пока нет. Папку можно создать сейчас, а заполнить позже.': [
    'Hali suhbat yo‘q. Jildni hozir yaratib, keyin to‘ldirish mumkin.',
    'No chats yet. You can create the folder now and fill it later.',
  ],
  'Создать папку': ['Jild yaratish', 'Create folder'],
  'Удалить папку': ['Jildni o‘chirish', 'Delete folder'],
  'Диалоги останутся': ['Suhbatlar qoladi', 'Chats will stay'],

  // Группы
  Группа: ['Guruh', 'Group'],
  'Новая группа': ['Yangi guruh', 'New Group'],
  'Название группы': ['Guruh nomi', 'Group name'],
  'Создать группу': ['Guruh yaratish', 'Create group'],
  Участники: ['A’zolar', 'Members'],
  'Выбрано: {count}': ['Tanlandi: {count}', 'Selected: {count}'],
  'Добавить участников': ['A’zo qo‘shish', 'Add members'],
  Добавить: ['Qo‘shish', 'Add'],
  'Все, кого нашли, уже в группе': [
    'Topilganlarning hammasi guruhda bor',
    'Everyone found is already in the group',
  ],
  'Изменить группу': ['Guruhni tahrirlash', 'Edit group'],
  создатель: ['asoschi', 'owner'],
  'участников: {count}': ['a’zolar: {count}', 'members: {count}'],
  'в сети: {count}': ['onlayn: {count}', 'online: {count}'],
  '{name} печатает…': ['{name} yozmoqda…', '{name} is typing…'],
  'печатают: {count}': ['yozmoqda: {count}', 'typing: {count}'],
  Исключить: ['Chiqarish', 'Remove'],
  'Исключить из группы: {name}': [
    'Guruhdan chiqarish: {name}',
    'Remove from group: {name}',
  ],
  'Исключить участника?': ['A’zo chiqarilsinmi?', 'Remove member?'],
  '{name} больше не увидит эту группу и переписку в ней.': [
    '{name} bu guruhni va undagi yozishmani boshqa ko‘rmaydi.',
    '{name} will no longer see this group or its messages.',
  ],
  'Выйти из группы': ['Guruhdan chiqish', 'Leave group'],
  'Выйти из группы?': ['Guruhdan chiqasizmi?', 'Leave group?'],
  'Группа исчезнет из вашего списка. Вернуться можно, только если вас снова добавят.':
    [
      'Guruh ro‘yxatingizdan yo‘qoladi. Faqat sizni yana qo‘shishsa, qaytishingiz mumkin.',
      'The group will disappear from your list. You can come back only if someone adds you again.',
    ],
  'Управлять группой станет другой участник.': [
    'Guruhni boshqa a’zo boshqaradi.',
    'Another member will become the owner.',
  ],
  'Удалить группу': ['Guruhni o‘chirish', 'Delete group'],
  'Удалить группу?': ['Guruh o‘chirilsinmi?', 'Delete group?'],
  'Группа и вся переписка исчезнут у всех участников, вернуть их будет нельзя.':
    [
      'Guruh va butun yozishma barcha a’zolarda o‘chadi, ularni qaytarib bo‘lmaydi.',
      'The group and all its messages will be gone for everyone. This cannot be undone.',
    ],
  'Удалить у всех': ['Hammada o‘chirish', 'Delete for everyone'],
  '{name} создал(а) группу «{title}»': [
    '{name} “{title}” guruhini yaratdi',
    '{name} created the group “{title}”',
  ],
  '{name} изменил(а) название группы на «{title}»': [
    '{name} guruh nomini “{title}” ga o‘zgartirdi',
    '{name} renamed the group to “{title}”',
  ],
  '{name} обновил(а) фото группы': [
    '{name} guruh rasmini yangiladi',
    '{name} updated the group photo',
  ],
  '{name} удалил(а) фото группы': [
    '{name} guruh rasmini o‘chirdi',
    '{name} removed the group photo',
  ],
  '{name} добавил(а): {names}': [
    '{name} qo‘shdi: {names}',
    '{name} added {names}',
  ],
  '{name} исключил(а): {names}': [
    '{name} chiqardi: {names}',
    '{name} removed {names}',
  ],
  '{name} покинул(а) группу': [
    '{name} guruhdan chiqdi',
    '{name} left the group',
  ],

  // Настройки
  'Имя и фото': ['Ism va rasm', 'Name and Photo'],
  Оформление: ['Ko‘rinish', 'Appearance'],
  Язык: ['Til', 'Language'],
  'Загрузить фото': ['Rasm yuklash', 'Upload photo'],
  'Нажмите на круг, чтобы выбрать фото': [
    'Rasm tanlash uchun doirani bosing',
    'Click the circle to choose a photo',
  ],
  'Удалить фото': ['Rasmni o‘chirish', 'Remove photo'],
  'Ваш логин: @{username}': [
    'Loginingiz: @{username}',
    'Your username: @{username}',
  ],
  Размер: ['O‘lcham', 'Size'],
  'Текст сообщений': ['Xabar matni', 'Message text'],
  'Так будет выглядеть текст': [
    'Matn shunday ko‘rinadi',
    'This is how text will look',
  ],
  'Отлично, читается легко': ['Zo‘r, o‘qish oson', 'Great, it is easy to read'],
  'Масштаб интерфейса': ['Interfeys masshtabi', 'Interface scale'],
  'Уменьшить масштаб': ['Kichraytirish', 'Zoom out'],
  'Увеличить масштаб': ['Kattalashtirish', 'Zoom in'],
  Тема: ['Mavzu', 'Theme'],
  'Как в системе': ['Tizimdagidek', 'Same as system'],
  Светлая: ['Yorug‘', 'Light'],
  Тёмная: ['Qorong‘i', 'Dark'],
  'Фон переписки': ['Suhbat foni', 'Chat background'],
  Зелёный: ['Yashil', 'Green'],
  Голубой: ['Havorang', 'Blue'],
  Закат: ['Shafaq', 'Sunset'],
  Сиреневый: ['Binafsha', 'Violet'],
  'Без узора': ['Naqshsiz', 'No pattern'],
  Клавиатура: ['Klaviatura', 'Keyboard'],
  'Отправлять по Enter': ['Enter bilan yuborish', 'Send with Enter'],
  'Новая строка: Shift+Enter': [
    'Yangi qator: Shift+Enter',
    'New line: Shift+Enter',
  ],
  'Отправка: Ctrl+Enter или ⌘+Enter': [
    'Yuborish: Ctrl+Enter yoki ⌘+Enter',
    'Send: Ctrl+Enter or ⌘+Enter',
  ],
  'Вернуть как было': ['Asl holiga qaytarish', 'Reset to defaults'],
  'Оформление сохраняется только в этом браузере': [
    'Ko‘rinish faqat shu brauzerda saqlanadi',
    'Appearance is saved only in this browser',
  ],
  'Оформление сохраняется только на этом телефоне': [
    'Ko‘rinish faqat shu telefonda saqlanadi',
    'Appearance is saved only on this phone',
  ],

  // Переписка
  Переписка: ['Yozishma', 'Messages'],
  'К списку диалогов': ['Suhbatlar ro‘yxatiga', 'Back to chats'],
  'Такого диалога нет': ['Bunday suhbat yo‘q', 'This chat does not exist'],
  'Загружаем переписку…': ['Xabarlar yuklanmoqda…', 'Loading messages…'],
  'ждём соединения…': ['ulanish kutilmoqda…', 'waiting for connection…'],
  'Найдите человека слева и напишите первым': [
    'Chapdan odam toping va birinchi bo‘lib yozing',
    'Find someone on the left and say hello',
  ],
  'Выберите диалог слева': [
    'Chapdan suhbatni tanlang',
    'Select a chat on the left',
  ],
  'Здесь можно хранить заметки, файлы и сообщения из других чатов': [
    'Bu yerda eslatmalar, fayllar va boshqa chatlardagi xabarlarni saqlash mumkin',
    'Keep notes, files and messages from other chats here',
  ],
  'Здесь пока пусто. Напишите первое сообщение': [
    'Hozircha bo‘sh. Birinchi xabarni yozing',
    'Nothing here yet. Write the first message',
  ],
  Прочитано: ['O‘qildi', 'Read'],
  Доставлено: ['Yetkazildi', 'Delivered'],
  'Не отправлено. Повторить': [
    'Yuborilmadi. Qayta urinish',
    'Not sent. Try again',
  ],
  'Переслано от: {name}': ['{name} dan uzatildi', 'Forwarded from {name}'],
  'Переслано: {name}': ['Uzatildi: {name}', 'Forwarded to {name}'],
  'Сообщение не найдено': ['Xabar topilmadi', 'Message not found'],
  'Сохранить в «Избранное»': [
    'Saqlangan xabarlarga qo‘shish',
    'Save to Saved Messages',
  ],
  'Сохранено в «Избранное»': [
    'Saqlangan xabarlarga qo‘shildi',
    'Saved to Saved Messages',
  ],

  // Меню сообщения, пересылка, удаление
  'Повторить отправку': ['Qayta yuborish', 'Resend'],
  Ответить: ['Javob berish', 'Reply'],
  'Не отвечать': ['Javobni bekor qilish', 'Cancel reply'],
  'Копировать текст': ['Matnni nusxalash', 'Copy text'],
  'Копировать выделенное': ['Belgilanganini nusxalash', 'Copy selected text'],
  Скопировано: ['Nusxalandi', 'Copied'],
  'Браузер не дал скопировать текст': [
    'Brauzer matnni nusxalashga ruxsat bermadi',
    'The browser did not allow copying',
  ],
  Переслать: ['Uzatish', 'Forward'],
  'В «Избранное»': ['Saqlab qo‘yish', 'Save'],
  'Сохранить у себя': ['O‘zimda saqlash', 'Keep a copy for yourself'],
  'Другие люди': ['Boshqa odamlar', 'Other people'],
  'Удалить сообщение?': ['Xabar o‘chirilsinmi?', 'Delete message?'],
  'Вернуть его будет нельзя.': [
    'Uni qaytarib bo‘lmaydi.',
    'This cannot be undone.',
  ],
  'Удалить также у собеседника ({name})': [
    'Suhbatdoshda ham o‘chirish ({name})',
    'Also delete for {name}',
  ],
  'Удалить у себя': ['Faqat menda o‘chirish', 'Delete for me'],

  // Полоса слева и меню диалога
  Разделы: ['Bo‘limlar', 'Sections'],
  'Все чаты': ['Barchasi', 'All Chats'],
  День: ['Kun', 'Day'],
  Ночь: ['Tun', 'Night'],
  'Дневной режим': ['Kunduzgi rejim', 'Day Mode'],
  'Добавить в папку': ['Jildga qo‘shish', 'Add to Folder'],
  'Отметить прочитанным': ['O‘qilgan deb belgilash', 'Mark as Read'],
  Готово: ['Tayyor', 'Done'],
  'Удалить чат?': ['Suhbat o‘chirilsinmi?', 'Delete chat?'],
  'Вся переписка исчезнет, вернуть её будет нельзя.': [
    'Butun yozishma o‘chadi, uni qaytarib bo‘lmaydi.',
    'All messages will be gone. This cannot be undone.',
  ],

  // Профиль собеседника
  Информация: ['Ma’lumot', 'Info'],
  Вложения: ['Biriktirmalar', 'Shared media'],
  Медиа: ['Media', 'Media'],
  Файлы: ['Fayllar', 'Files'],
  Голосовые: ['Ovozli', 'Voice'],
  Вы: ['Siz', 'You'],
  'Загружаем…': ['Yuklanmoqda…', 'Loading…'],
  'Показать ещё': ['Yana ko‘rsatish', 'Show more'],
  'Фото и видео пока нет': [
    'Hali rasm va video yo‘q',
    'No photos or videos yet',
  ],
  'Файлов пока нет': ['Hali fayl yo‘q', 'No files yet'],
  'Голосовых и кружков пока нет': [
    'Hali ovozli va video xabarlar yo‘q',
    'No voice or video messages yet',
  ],

  // Поле ввода, запись, вложения
  Сообщение: ['Xabar', 'Message'],
  Прикрепить: ['Biriktirish', 'Attach'],
  'Фото или видео': ['Rasm yoki video', 'Photo or video'],
  'Отпустите, чтобы прикрепить': [
    'Biriktirish uchun qo‘yib yuboring',
    'Drop to attach',
  ],
  'Отправка файлов': ['Fayllarni yuborish', 'Send files'],
  'Файлы: {count}': ['Fayllar: {count}', 'Files: {count}'],
  Подпись: ['Izoh', 'Caption'],
  'Отменить отправку, загружено {percent}%': [
    'Yuborishni bekor qilish, {percent}% yuklandi',
    'Cancel sending, {percent}% uploaded',
  ],
  'Пустые файлы и файлы больше 50 МБ отправить нельзя': [
    'Bo‘sh va 50 MB dan katta fayllarni yuborib bo‘lmaydi',
    'Empty files and files over 50 MB cannot be sent',
  ],
  'Голосовое: удерживайте, чтобы записать, нажмите, чтобы перейти к кружку': [
    'Ovozli xabar: yozish uchun bosib turing, video xabarga o‘tish uchun bir marta bosing',
    'Voice: hold to record, tap to switch to video',
  ],
  'Кружок: удерживайте, чтобы записать, нажмите, чтобы перейти к голосовому': [
    'Video xabar: yozish uchun bosib turing, ovozliga o‘tish uchun bir marta bosing',
    'Video message: hold to record, tap to switch to voice',
  ],
  'Удерживайте кнопку, чтобы записать голосовое': [
    'Ovozli xabar yozish uchun tugmani bosib turing',
    'Hold the button to record a voice message',
  ],
  'Удерживайте кнопку, чтобы записать кружок': [
    'Video xabar yozish uchun tugmani bosib turing',
    'Hold the button to record a video message',
  ],
  'Удалить запись': ['Yozuvni o‘chirish', 'Delete recording'],
  'Отправить запись': ['Yozuvni yuborish', 'Send recording'],
  'Идёт запись': ['Yozilmoqda', 'Recording'],
  'Влево: отмена': ['Chapga suring: bekor qilish', 'Slide left to cancel'],
  'Готово, можно отправлять': ['Tayyor, yuborish mumkin', 'Ready to send'],
  'Готово, отпустите кнопку': [
    'Tayyor, tugmani qo‘yib yuboring',
    'Done, release the button',
  ],
  'Слишком короткая запись': ['Yozuv juda qisqa', 'Recording is too short'],
  'Изображение с камеры': ['Kamera tasviri', 'Camera preview'],
  'Запись голоса работает только по https или на localhost': [
    'Ovoz yozish faqat https yoki localhost orqali ishlaydi',
    'Voice recording works only over https or on localhost',
  ],
  'Микрофон не найден': ['Mikrofon topilmadi', 'Microphone not found'],
  'Нет доступа к микрофону. Разрешите его в настройках браузера': [
    'Mikrofonga ruxsat yo‘q. Brauzer sozlamalarida ruxsat bering',
    'No access to the microphone. Allow it in your browser settings',
  ],
  'Нет доступа к микрофону. Разрешите его в настройках телефона': [
    'Mikrofonga ruxsat yo‘q. Telefon sozlamalarida ruxsat bering',
    'No microphone access. Allow it in your phone settings',
  ],
  'Запись видео работает только по https или на localhost': [
    'Video yozish faqat https yoki localhost orqali ishlaydi',
    'Video recording works only over https or on localhost',
  ],
  'Не нашли камеру или микрофон': [
    'Kamera yoki mikrofon topilmadi',
    'Camera or microphone not found',
  ],
  'Нет доступа к камере и микрофону. Разрешите его в настройках браузера': [
    'Kamera va mikrofonga ruxsat yo‘q. Brauzer sozlamalarida ruxsat bering',
    'No access to the camera and microphone. Allow it in your browser settings',
  ],
  'Нет доступа к камере и микрофону. Разрешите его в настройках телефона': [
    'Kamera va mikrofonga ruxsat yo‘q. Telefon sozlamalarida ruxsat bering',
    'No camera or microphone access. Allow it in your phone settings',
  ],
  Пауза: ['Pauza', 'Pause'],
  Перемотка: ['Vaqtni surish', 'Seek'],
  'Слушать голосовое': ['Ovozli xabarni tinglash', 'Play voice message'],
  'Смотреть видео': ['Videoni ko‘rish', 'Watch video'],
  'Смотреть видеосообщение': ['Video xabarni ko‘rish', 'Play video message'],
  'Открыть фото': ['Rasmni ochish', 'Open photo'],
  Фото: ['Rasm', 'Photo'],
  Видео: ['Video', 'Video'],
  Файл: ['Fayl', 'File'],
  файл: ['fayl', 'file'],
  'Голосовое сообщение': ['Ovozli xabar', 'Voice message'],
  Видеосообщение: ['Video xabar', 'Video message'],
  'Не получилось открыть файл. Подойдёт JPEG, PNG или WebP': [
    'Faylni ochib bo‘lmadi. JPEG, PNG yoki WebP mos keladi',
    'Could not open the file. Use JPEG, PNG or WebP',
  ],
  'Не получилось сжать фото': [
    'Rasmni siqib bo‘lmadi',
    'Could not compress the photo',
  ],

  // Даты, присутствие, размеры
  Сегодня: ['Bugun', 'Today'],
  Вчера: ['Kecha', 'Yesterday'],
  вчера: ['kecha', 'yesterday'],
  'в сети': ['onlayn', 'online'],
  'не в сети': ['oflayn', 'offline'],
  'в сети сегодня в {time}': [
    'bugun soat {time} da onlayn edi',
    'last seen today at {time}',
  ],
  'в сети вчера в {time}': [
    'kecha soat {time} da onlayn edi',
    'last seen yesterday at {time}',
  ],
  'в сети {date}': ['{date} kuni onlayn edi', 'last seen {date}'],
  '{size} Б': ['{size} B', '{size} B'],
  '{size} КБ': ['{size} KB', '{size} KB'],
  '{size} МБ': ['{size} MB', '{size} MB'],

  // Ошибки связи
  'Сервер не отвечает': ['Server javob bermayapti', 'Server not responding'],
  'Сервер не отвечает. Проверьте подключение': [
    'Server javob bermayapti. Ulanishni tekshiring',
    'Server not responding. Check your connection',
  ],
  'Не удалось выполнить запрос': [
    'So‘rovni bajarib bo‘lmadi',
    'The request failed',
  ],
  'Не удалось загрузить файл': [
    'Faylni yuklab bo‘lmadi',
    'Could not upload the file',
  ],
  'К последним сообщениям': ['Oxirgi xabarlarga', 'To the latest messages'],
  'Не удалось открыть выбор файлов. Попробуйте ещё раз': [
    'Fayl tanlash oynasi ochilmadi. Qayta urinib ko‘ring',
    'Could not open the file picker. Try again',
  ],
  'Перевернуть камеру': ['Kamerani almashtirish', 'Flip camera'],
  'Не удалось сохранить файл': [
    'Faylni saqlab bo‘lmadi',
    'Could not save the file',
  ],
  'Не удалось скачать файл': [
    'Faylni yuklab olib bo‘lmadi',
    'Could not download the file',
  ],
  'Файл сохранён': ['Fayl saqlandi', 'File saved'],
  'На телефоне нет приложения для такого файла': [
    'Telefonda bunday fayl uchun ilova yo‘q',
    'No app on this phone can open this file',
  ],
  'Отправка отменена': ['Yuborish bekor qilindi', 'Sending canceled'],

  // Ответы сервера: он всегда пишет по-русски
  'Ошибка сервера': ['Server xatosi', 'Server error'],
  'Неверный логин или пароль': [
    'Login yoki parol noto‘g‘ri',
    'Wrong username or password',
  ],
  'Нужно войти заново': ['Qaytadan kirish kerak', 'Please log in again'],
  'Этот логин уже занят': ['Bu login band', 'This username is taken'],
  'Слишком много попыток. Подождите минуту': [
    'Urinishlar juda ko‘p. Bir daqiqa kuting',
    'Too many attempts. Wait a minute',
  ],
  'На этот email уже есть аккаунт': [
    'Bu email bilan hisob mavjud',
    'An account with this email already exists',
  ],
  'Введите настоящий email': ['Haqiqiy email kiriting', 'Enter a valid email'],
  'Код состоит из 6 цифр': [
    'Kod 6 ta raqamdan iborat',
    'The code has 6 digits',
  ],
  'Неверный код': ['Kod noto‘g‘ri', 'Wrong code'],
  'Код больше не действует. Запросите новый': [
    'Kod endi amal qilmaydi. Yangisini so‘rang',
    'The code is no longer valid. Request a new one',
  ],
  'Новый код можно запросить через минуту': [
    'Yangi kodni bir daqiqadan so‘ng so‘rash mumkin',
    'You can request a new code in a minute',
  ],
  'Вы запросили слишком много кодов. Попробуйте через полчаса': [
    'Juda ko‘p kod so‘radingiz. Yarim soatdan so‘ng urinib ko‘ring',
    'You requested too many codes. Try again in half an hour',
  ],
  'Начните регистрацию заново': [
    'Ro‘yxatdan o‘tishni qaytadan boshlang',
    'Please start signing up again',
  ],
  'Не удалось отправить письмо. Проверьте адрес и попробуйте ещё раз': [
    'Xatni yuborib bo‘lmadi. Manzilni tekshirib, qayta urinib ko‘ring',
    'Could not send the email. Check the address and try again',
  ],
  'Введите логин': ['Loginni kiriting', 'Enter your username'],
  'Введите пароль': ['Parolni kiriting', 'Enter your password'],
  'Введите имя': ['Ismni kiriting', 'Enter your name'],
  'Логин: от 3 до 24 символов, латинские буквы, цифры и _': [
    'Login: 3 tadan 24 tagacha belgi, lotin harflari, raqamlar va _',
    'Username: 3 to 24 characters, Latin letters, digits and _',
  ],
  'Имя: от 1 до 48 символов': [
    'Ism: 1 tadan 48 tagacha belgi',
    'Name: 1 to 48 characters',
  ],
  'Пароль: не короче 8 символов': [
    'Parol: kamida 8 ta belgi',
    'Password: at least 8 characters',
  ],
  'Сообщение: до 4000 символов': [
    'Xabar: 4000 tagacha belgi',
    'Message: up to 4000 characters',
  ],
  'Сообщение: от 1 до 4000 символов': [
    'Xabar: 1 tadan 4000 tagacha belgi',
    'Message: 1 to 4000 characters',
  ],
  'Диалог не найден': ['Suhbat topilmadi', 'Chat not found'],
  'Пользователь не найден': ['Foydalanuvchi topilmadi', 'User not found'],
  'Фото не найдено': ['Rasm topilmadi', 'Photo not found'],
  'Нужна картинка JPEG, PNG или WebP': [
    'JPEG, PNG yoki WebP rasm kerak',
    'The picture must be JPEG, PNG or WebP',
  ],
  'Папка не найдена': ['Jild topilmadi', 'Folder not found'],
  'Папок может быть не больше 20': [
    'Jildlar 20 tadan oshmasligi kerak',
    'You can have up to 20 folders',
  ],
  'Введите название папки': ['Jild nomini kiriting', 'Enter a folder name'],
  'Название папки: от 1 до 24 символов': [
    'Jild nomi: 1 tadan 24 tagacha belgi',
    'Folder name: 1 to 24 characters',
  ],
  'Введите название группы': ['Guruh nomini kiriting', 'Enter a group name'],
  'Название группы: от 1 до 64 символов': [
    'Guruh nomi: 1 tadan 64 tagacha belgi',
    'Group name: 1 to 64 characters',
  ],
  'Выберите участников': ['A’zolarni tanlang', 'Choose members'],
  'В группе может быть не больше 200 участников': [
    'Guruhda 200 tadan ortiq a’zo bo‘lmasligi kerak',
    'A group can have up to 200 members',
  ],
  'Группа не найдена': ['Guruh topilmadi', 'Group not found'],
  'Участник не найден': ['A’zo topilmadi', 'Member not found'],
  'Это может сделать только создатель группы': [
    'Buni faqat guruh asoschisi qila oladi',
    'Only the group owner can do this',
  ],
  'Чужое сообщение может удалить только создатель группы': [
    'Boshqaning xabarini faqat guruh asoschisi o‘chira oladi',
    'Only the group owner can delete other people’s messages',
  ],
  'Из группы можно только выйти': [
    'Guruhdan faqat chiqish mumkin',
    'You can only leave a group',
  ],
  'Файл пустой': ['Fayl bo‘sh', 'The file is empty'],
  'Файл не найден': ['Fayl topilmadi', 'File not found'],
  'Файл больше 50 МБ': [
    'Fayl 50 MB dan katta',
    'The file is larger than 50 MB',
  ],
} satisfies Record<string, [uz: string, en: string]>;
