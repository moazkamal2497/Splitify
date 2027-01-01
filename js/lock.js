// The "Saved bills" page, and the password that opens it.
// The password keeps the page from someone else holding the device. It doesn't encrypt what is saved.
// Loaded before the script in index.html, and uses its helpers ($, t, setError and so on).

const LOCK_TEXT = {
    en: {
        closePage: 'Close',
        password: 'Password',
        passwordIntro: 'Choose a password for this page, so nobody else holding this device can see your bills. If your phone offers to save it, accept: next time you can open the page with your face or fingerprint.',
        newPassword: 'New password',
        repeatPassword: 'Type it again',
        savePassword: 'Save the password',
        changePassword: 'Change the password',
        passwordSaved: 'The password is saved.',
        passwordShort: 'Use at least 4 letters or numbers.',
        passwordDifferent: 'The two passwords aren\'t the same.',
        passwordNotSaved: 'The password couldn\'t be saved. The browser has no room left, or it blocks saving.',
        unlock: 'Open',
        unlockWrong: 'Wrong password.',
        unlockWait: seconds => `Too many tries. Wait ${seconds} seconds.`,
        forgotPassword: 'Forgot the password?',
        forgotConfirm: 'In 3 days you can choose a new password here, and your bills stay as they are. If you remember the old one before that, just use it. Continue?',
        forgotWait: date => `You can choose a new password after ${date}. Your bills stay as they are.`,
        forgotReady: 'Choose a new password',
        forgotOffline: 'Connect to the internet and try again.',
        forgotCancelled: 'Someone asked for a new password on this device. Now that you\'ve opened the page, that request is cancelled.',
        hideButton: 'Hide the "Saved bills" button',
        lockNote: 'This page locks as soon as you leave it. A backup file has no password.',
        lockNoteHidden: 'The button is hidden. To open this page, tap the word Splitify at the top 5 times, then type your password.',
    },
    ar: {
        closePage: 'إغلاق',
        password: 'الباسورد',
        passwordIntro: 'اختار باسورد للصفحة دي، عشان محدش غيرك ماسك الجهاز يشوف فواتيرك. ولو موبايلك عرض يحفظه، وافق: هتفتح الصفحة بعد كده بوشك أو بصمتك.',
        newPassword: 'باسورد جديد',
        repeatPassword: 'اكتبه تاني',
        savePassword: 'حفظ الباسورد',
        changePassword: 'تغيير الباسورد',
        passwordSaved: 'الباسورد اتحفظ.',
        passwordShort: 'اكتب 4 حروف أو أرقام على الأقل.',
        passwordDifferent: 'الباسوردين مش زي بعض.',
        passwordNotSaved: 'الباسورد لم يُحفظ. مفيش مساحة في المتصفح، أو الحفظ مقفول.',
        unlock: 'فتح',
        unlockWrong: 'الباسورد مش صح.',
        unlockWait: seconds => `محاولات كتير. استنى ${seconds} ثانية.`,
        forgotPassword: 'نسيت الباسورد؟',
        forgotConfirm: 'بعد 3 أيام هتقدر تعمل باسورد جديد من هنا، وفواتيرك هتفضل زي ما هي. ولو افتكرت القديم قبلها، ادخل بيه عادي. تكمل؟',
        forgotWait: date => `هتقدر تعمل باسورد جديد بعد ${date}. فواتيرك زي ما هي.`,
        forgotReady: 'اعمل باسورد جديد',
        forgotOffline: 'اتصل بالإنترنت وجرّب مرة أخرى.',
        forgotCancelled: 'حد طلب باسورد جديد من الجهاز ده. دلوقتي بعد ما فتحت الصفحة، الطلب اتلغى.',
        hideButton: 'إخفاء زرار "فواتيري"',
        lockNote: 'الصفحة دي بتتقفل لوحدها أول ما تخرج منها. ملف النسخة الاحتياطية نفسه من غير باسورد.',
        lockNoteHidden: 'الزرار مخفي. عشان تفتح الصفحة: دوس على كلمة Splitify فوق 5 مرات، واكتب الباسورد.',
    },
};

const LOCK_KEY = 'splitify-lock';
const HASH_ROUNDS = 200000; // Makes guessing slow
const SHORTEST_PASSWORD = 4;
const FREE_TRIES = 5; // Then a wait after every few more
const TRIES_WAIT = 30 * 1000;
const FORGOT_WAIT = 3 * 24 * 60 * 60 * 1000;
const TAPS_TO_OPEN = 5;
const LONGEST_AWAY = 60 * 1000;

const canLock = !!(window.crypto && crypto.subtle); // Not on an insecure address

let isUnlocked = false; // Only until the page closes
let isChoosing = false; // Changing the password, or replacing a forgotten one
let keepPageOpen = false; // While choosing where a backup goes, or which file to restore
let lockMessage = '';
let mainScroll = 0;
let leftAt = 0;
let titleTaps = [];

// ---- The password ----

// { salt, hash, rounds, tries, waitUntil, newAfter, hideButton }, or null before choosing a password
function readLock() {
    try { return JSON.parse(localStorage.getItem(LOCK_KEY)); } catch { return null; }
}

function storeLock(lock) {
    try {
        localStorage.setItem(LOCK_KEY, JSON.stringify(lock));
        return true;
    } catch {
        return false;
    }
}

const toHex = bytes => [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
const fromHex = text => Uint8Array.from(text.match(/../g), pair => parseInt(pair, 16));

// The password itself is never saved, only this
async function hashPassword(password, salt, rounds) {
    // The same digits from an Arabic or an English keyboard count as the same password
    const typed = password.normalize('NFKC')
        .replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit))
        .replace(/[۰-۹]/g, digit => '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit));
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(typed), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations: rounds }, key, 256);
    return toHex(new Uint8Array(bits));
}

async function savePassword(event) {
    event.preventDefault();
    const password = $('newPassword').value;
    const problem = [...password].length < SHORTEST_PASSWORD ? 'passwordShort' :
        password !== $('repeatPassword').value ? 'passwordDifferent' : '';
    clearPasswordErrors();
    if (problem) {
        setError(problem === 'passwordShort' ? 'newPassword' : 'repeatPassword', 'passwordError', problem);
        return;
    }

    const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await hashPassword(password, salt, HASH_ROUNDS);
    const hideButton = readLock()?.hideButton === true;
    if (!storeLock({ salt, hash, rounds: HASH_ROUNDS, tries: 0, waitUntil: 0, newAfter: null, hideButton })) {
        setError('newPassword', 'passwordError', 'passwordNotSaved');
        return;
    }
    if (!isPageOpen()) return;
    isUnlocked = true;
    isChoosing = false;
    lockMessage = 'passwordSaved';
    clearPasswords();
    renderBills();
    showPageTop();
}

async function unlockPage(event) {
    event.preventDefault();
    const lock = readLock();
    if (!lock) {
        renderBills();
        return;
    }
    if (!$('unlockField').value) {
        $('unlockField').focus();
        return;
    }
    // Ignore a wait that is too long: the device's clock has been changed
    const wait = lock.waitUntil - Date.now();
    if (wait > 0 && wait <= TRIES_WAIT) {
        tellUnlock(t('unlockWait', Math.ceil(wait / 1000)));
        return;
    }

    $('unlockBtn').disabled = true;
    const isRight = await hashPassword($('unlockField').value, lock.salt, lock.rounds) === lock.hash;
    $('unlockBtn').disabled = false;
    if (!isPageOpen()) return;
    $('unlockField').value = '';
    if (!isRight) {
        const tries = lock.tries + 1;
        storeLock({ ...lock, tries, waitUntil: tries % FREE_TRIES === 0 ? Date.now() + TRIES_WAIT : 0 });
        tellUnlock(t('unlockWrong'));
        $('unlockField').focus();
        return;
    }
    storeLock({ ...lock, tries: 0, waitUntil: 0, newAfter: null });
    isUnlocked = true;
    lockMessage = lock.newAfter ? 'forgotCancelled' : '';
    clearPasswordErrors();
    renderBills();
    showPageTop();
}

function tellUnlock(text) {
    $('unlockError').textContent = text;
    $('unlockError').hidden = !text;
}

// ---- Forgetting the password: the bills stay, and a new password can be chosen after a wait ----

// From the server, so changing the device's clock doesn't skip the wait
async function realTime() {
    const response = await fetch(`./?time=${Date.now()}`, { method: 'HEAD', cache: 'no-store' });
    const time = Date.parse(response.headers.get('date'));
    if (!time) throw new Error('No time');
    return time;
}

const waitText = time => t('forgotWait', new Date(time).toLocaleString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB',
    { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }));

async function forgetPassword() {
    const isAsking = !readLock()?.newAfter;
    if (isAsking && !confirm(t('forgotConfirm'))) return;
    let now;
    try {
        now = await realTime();
    } catch {
        tellUnlock(t('forgotOffline'));
        return;
    }
    const lock = readLock();
    if (!lock || !isPageOpen()) return;
    if (isAsking) storeLock({ ...lock, newAfter: now + FORGOT_WAIT });
    else isChoosing = now >= lock.newAfter;
    tellUnlock(isAsking || isChoosing ? '' : waitText(lock.newAfter));
    renderBills();
    if (isChoosing) $('newPassword').focus();
}

// ---- Opening and closing the page ----

const isPageOpen = () => !$('billsPage').hidden;

// What the page shows: choose a password, type it, or the bills
function pageStep() {
    if (!canLock) return 'bills';
    if (!readLock() || isChoosing) return 'choose';
    return isUnlocked ? 'bills' : 'locked';
}

function openBillsPage() {
    if (isPageOpen()) return;
    mainScroll = scrollY;
    $('mainPage').hidden = true;
    $('billsPage').hidden = false;
    history.pushState({ billsPage: true }, ''); // So going back closes it
    renderBills();
    showPageTop();
}

function showPageTop() {
    scrollTo(0, 0);
    $({ choose: 'newPassword', locked: 'unlockField', bills: 'billsPageTitle' }[pageStep()]).focus({ preventScroll: true });
}

// Closing it always locks it
function closeBillsPage() {
    if (!isPageOpen()) return;
    isUnlocked = false;
    isChoosing = false;
    lockMessage = '';
    clearPasswords();
    clearPasswordErrors();
    $('billsPage').hidden = true;
    $('mainPage').hidden = false;
    render();
    scrollTo(0, mainScroll);
    if (history.state?.billsPage) history.back();
}

function clearPasswords() {
    ['newPassword', 'repeatPassword', 'unlockField'].forEach(id => { $(id).value = ''; });
}

function clearPasswordErrors() {
    ['newPassword', 'repeatPassword'].forEach(id => setError(id, 'passwordError', ''));
    tellUnlock('');
}

function countTitleTaps() {
    const now = Date.now();
    titleTaps = [...titleTaps.filter(time => now - time < 3000), now];
    if (titleTaps.length < TAPS_TO_OPEN) return;
    titleTaps = [];
    openBillsPage();
}

function renderLock() {
    const step = pageStep();
    const lock = readLock();
    const isHidden = lock?.hideButton === true;
    $('billsPageCard').hidden = isHidden;
    $('savedNote').hidden = saveFailed || isHidden;

    $('billsPageTitle').textContent = t(step === 'locked' ? 'password' : 'billsTitle');
    $('passwordForm').hidden = step !== 'choose';
    $('cancelPasswordBtn').hidden = !lock;
    $('unlockForm').hidden = step !== 'locked';
    $('billsContent').hidden = step !== 'bills';

    const isWaiting = !!lock?.newAfter;
    const isReady = isWaiting && Date.now() >= lock.newAfter;
    $('forgotBtn').hidden = isWaiting && !isReady;
    $('forgotBtn').textContent = t(isReady ? 'forgotReady' : 'forgotPassword');
    $('forgotNote').hidden = !isWaiting || isReady;
    $('forgotNote').textContent = isWaiting ? waitText(lock.newAfter) : '';

    $('lockMessage').hidden = !lockMessage;
    $('lockMessage').textContent = lockMessage ? t(lockMessage) : '';
    $('lockSettings').hidden = !canLock;
    $('hideButtonToggle').checked = isHidden;
    $('lockNote').textContent = t(isHidden ? 'lockNoteHidden' : 'lockNote');
}

function setUpLock() {
    history.scrollRestoration = 'manual'; // The page puts the scroll back itself
    if (history.state?.billsPage) history.replaceState(null, '');
    window.addEventListener('popstate', closeBillsPage);

    $('billsPageBtn').addEventListener('click', openBillsPage);
    $('appTitle').addEventListener('click', countTitleTaps);
    $('closeBillsBtn').addEventListener('click', closeBillsPage);
    $('passwordForm').addEventListener('submit', savePassword);
    $('unlockForm').addEventListener('submit', unlockPage);
    $('forgotBtn').addEventListener('click', forgetPassword);
    $('changePasswordBtn').addEventListener('click', () => {
        isChoosing = true;
        lockMessage = '';
        renderBills();
        showPageTop();
    });
    $('cancelPasswordBtn').addEventListener('click', () => {
        isChoosing = false;
        clearPasswords();
        clearPasswordErrors();
        renderBills();
        showPageTop();
    });
    $('hideButtonToggle').addEventListener('change', event => {
        storeLock({ ...readLock(), hideButton: event.target.checked });
        renderBills();
    });

    // Leaving the app locks the page, except to put a backup somewhere or pick one
    document.addEventListener('pointerdown', () => { keepPageOpen = false; }, true);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) leftAt = Date.now();
        const isAwayTooLong = !document.hidden && Date.now() - leftAt > LONGEST_AWAY;
        if (isUnlocked && canLock && (document.hidden ? !keepPageOpen : isAwayTooLong)) closeBillsPage();
    });
}
