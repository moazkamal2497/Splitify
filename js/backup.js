// Saving every bill to a file, and bringing them back on this device or another one.
// Loaded before the script in index.html, and uses its helpers ($, t, roundMoney and so on).

const BACKUP_TEXT = {
    en: {
        backupTitle: 'Backup',
        saveBackup: 'Save a backup',
        restoreBackup: 'Restore a backup',
        backupNote: 'A backup is a file with all your bills, groups and InstaPay details. Keep it off this device, such as in iCloud or Google Drive, in case you lose the device or change it.',
        backupNoteEmpty: 'Have a backup from another device? Restore it here.',
        backupLast: (date, newer) => `Last backup: ${date}.${newer ? ` Newer bills not in it: ${newer}.` : ''}`,
        backupShared: 'Check that the file reached the place you chose.',
        backupDownloaded: 'The file is in your downloads. Move it somewhere off this device.',
        restored: count => `${count} ${count === 1 ? 'bill' : 'bills'} restored.`,
        restoredGroups: count => `Groups restored: ${count}.`,
        restoredNothing: 'You already have everything in this backup.',
        restoreDamaged: count => `Damaged bills that couldn't be restored: ${count}.`,
        restoreWrongFile: 'This file isn\'t a Splitify backup.',
        restoreNoRoom: 'The browser has no room for these bills, so nothing was restored.',
    },
    ar: {
        backupTitle: 'النسخة الاحتياطية',
        saveBackup: 'حفظ نسخة',
        restoreBackup: 'استرجاع نسخة',
        backupNote: 'النسخة الاحتياطية ملف فيه كل فواتيرك ومجموعاتك وبيانات InstaPay. احفظه بره الجهاز ده، زي iCloud أو Google Drive، عشان لو ضاع أو غيّرته.',
        backupNoteEmpty: 'عندك نسخة احتياطية من جهاز تاني؟ رجّعها من هنا.',
        backupLast: (date, newer) => `آخر نسخة احتياطية: ${date}.${newer ? ` فواتير جديدة لسه مش فيها: ${newer}.` : ''}`,
        backupShared: 'اتأكد إن الملف وصل للمكان اللي اخترته.',
        backupDownloaded: 'الملف نزل في التنزيلات. انقله لمكان بره الجهاز ده.',
        restored: count => `رجعت ${arabicBills(count)}.`,
        restoredGroups: count => `مجموعات رجعت: ${count}.`,
        restoredNothing: 'كل اللي في النسخة دي موجود عندك بالفعل.',
        restoreDamaged: count => `فواتير تالفة في الملف وما رجعتش: ${count}.`,
        restoreWrongFile: 'الملف ده مش نسخة احتياطية من Splitify.',
        restoreNoRoom: 'مفيش مساحة في المتصفح للفواتير دي، فما رجعش منها حاجة.',
    },
};

const BACKUP_DATE_KEY = 'splitify-last-backup';
const BACKUP_MAX_SIZE = 10 * 1024 * 1024;

let backupMessage = null; // What came of the last save or restore: { texts, failed }

function arabicBills(count) {
    return {
        one: 'فاتورة واحدة',
        two: 'فاتورتين',
        few: `${count} فواتير`,
    }[arabicPlural.select(count)] || `${count} فاتورة`;
}

// ---- Saving ----

async function saveBackup() {
    saveNow();
    const { list } = billsWithOpen(loadBills() || []); // Also has the open bills when there's no room to save them
    const now = new Date();
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(part => String(part).padStart(2, '0')).join('-');
    const content = JSON.stringify({ app: 'Splitify', savedAt: now.getTime(), bills: list, accounts: [...accounts], groups: loadGroups() });
    // A plain text file, because phones share those everywhere
    const file = new File([content], `splitify-backup-${day}.txt`, { type: 'text/plain' });

    // On a phone, choose where to keep it. A computer downloads it
    let shared = false;
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
        keepPageOpen = true;
        try {
            await navigator.share({ files: [file] });
            shared = true;
        } catch (problem) {
            if (problem.name === 'AbortError') return; // Closed without choosing a place
        } finally {
            keepPageOpen = false;
        }
    }
    if (!shared) download(file);
    rememberBackup(now.getTime());
    tellBackup([[shared ? 'backupShared' : 'backupDownloaded']]);
}

function download(file) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

function rememberBackup(time) {
    try { localStorage.setItem(BACKUP_DATE_KEY, String(time)); } catch { /* Only the date isn't remembered */ }
}

function lastBackup() {
    try { return Number(localStorage.getItem(BACKUP_DATE_KEY)) || 0; } catch { return 0; }
}

// ---- Restoring ----

// Adds only the bills and groups that are missing. The ones already here stay as they are, because they may be newer
async function restoreBackup(file) {
    let backup = null;
    try {
        if (file.size <= BACKUP_MAX_SIZE) backup = JSON.parse(await file.text());
    } catch { /* Not a backup, as the next line finds out */ }
    if (!backup || backup.app !== 'Splitify' || !Array.isArray(backup.bills)) {
        tellBackup([['restoreWrongFile']], true);
        return;
    }

    saveNow();
    const bills = loadBills() || [];
    const known = new Set(bills.map(bill => bill.id));
    const found = backup.bills.map(cleanBill);
    const missing = found.filter(bill => {
        if (!bill || known.has(bill.id)) return false;
        known.add(bill.id);
        return true;
    });
    if (missing.length > 0 && !storeBills([...bills, ...missing].sort((a, b) => b.id - a.id))) {
        tellBackup([['restoreNoRoom']], true);
        return;
    }

    restoreAccounts(backup.accounts);
    const newGroups = restoreGroups(backup.groups);
    if (backup.savedAt > lastBackup() && backup.savedAt <= Date.now()) rememberBackup(backup.savedAt);
    if (missing.length > 0) protectBills();

    const damaged = found.filter(bill => !bill).length;
    const texts = [];
    if (missing.length > 0) texts.push(['restored', missing.length]);
    if (newGroups > 0) texts.push(['restoredGroups', newGroups]);
    if (texts.length === 0 && damaged === 0) texts.push(['restoredNothing']);
    if (damaged > 0) texts.push(['restoreDamaged', damaged]);
    tellBackup(texts, damaged > 0);
    scrollTo(0, 0);
}

function restoreAccounts(saved) {
    (Array.isArray(saved) ? saved : []).forEach(entry => {
        const [name, account] = Array.isArray(entry) ? entry.map(part => cleanText(part, 120).trim()) : [];
        if (name && account && !accounts.has(accountKey(name))) accounts.set(accountKey(name), account);
    });
    storeAccounts();
}

// Returns how many were added
function restoreGroups(saved) {
    const groups = loadGroups();
    const count = groups.length;
    cleanList(saved).forEach(group => {
        const name = cleanText(group.name, 60).trim();
        const names = [];
        (Array.isArray(group.people) ? group.people : []).map(each => cleanText(each, 60).trim()).forEach(each => {
            if (each && !names.some(other => sameName(other, each))) names.push(each);
        });
        const isKnown = groups.some(each => sameName(each.name, name));
        if (name && !isKnown && names.length >= SMALLEST_GROUP) groups.push({ name, people: names });
    });
    return groups.length > count && storeGroups(groups) ? groups.length - count : 0;
}

// ---- Checking a file before using it: it may be damaged, or made by someone else ----

const cleanText = (value, longest) => (typeof value === 'string' ? value.slice(0, longest) : '');
const cleanAmount = value => (Number.isFinite(value) && value >= 0 ? roundMoney(value) : null);
const cleanPercent = value => String(Math.min(100, Math.max(0, parseFloat(value) || 0)));
const cleanTyped = value => String(cleanAmount(parseFloat(value)) || ''); // An amount in a field, or an empty field
const cleanList = value => (Array.isArray(value) ? value.filter(each => each && typeof each === 'object') : []);
const cleanPaid = ({ paid }) => (cleanAmount(paid) ? { paid: cleanAmount(paid) } : {}); // What someone has paid back

// The bill with nothing unexpected in it, or null if it can't be used
function cleanBill(bill) {
    if (!bill || !Number.isSafeInteger(bill.id) || bill.id <= 0 || !Object.keys(MODES).includes(bill.mode)) return null;
    const content = { order: cleanOrder, equal: cleanEqual, receipt: cleanReceipt }[bill.mode](bill);
    if (!content) return null;
    const { fees = {}, payer = {} } = bill;
    return {
        id: bill.id,
        mode: bill.mode,
        total: cleanAmount(bill.total) ?? 0,
        left: cleanAmount(bill.left),
        fees: {
            servicePercent: cleanPercent(fees?.servicePercent),
            taxPercent: cleanPercent(fees?.taxPercent),
            serviceToggle: fees?.serviceToggle === true,
            taxToggle: fees?.taxToggle === true,
            isDelivery: fees?.isDelivery === true,
            deliveryAmount: cleanTyped(fees?.deliveryAmount),
            discountAmount: cleanTyped(fees?.discountAmount),
            tipAmount: cleanTyped(fees?.tipAmount),
        },
        payer: { name: cleanText(payer?.name, 200), account: cleanText(payer?.account, 120) },
        ...content,
    };
}

function cleanOrder({ people: saved }) {
    const people = cleanList(saved).map(person => {
        const items = (Array.isArray(person.items) ? person.items : []).map(cleanAmount).filter(price => price > 0);
        return { name: cleanText(person.name, 200), items, amount: sumItems(items), ...cleanPaid(person) };
    }).filter(person => person.name.trim() && person.items.length > 0);
    return people.length > 0 ? { people } : null;
}

function cleanEqual({ equalBill: saved }) {
    const totalBill = cleanAmount(saved?.totalBill);
    const numPeople = saved?.numPeople;
    if (!(totalBill > 0 && Number.isSafeInteger(numPeople) && numPeople > 0)) return null;
    const people = cleanList(saved.people).map(person => ({ name: cleanText(person.name, 200), ...cleanPaid(person) }));
    const isComplete = people.length === numPeople && people.every(person => person.name.trim());
    return { equalBill: { totalBill, numPeople, people: isComplete ? people : [] } };
}

function cleanReceipt({ receipt: saved }) {
    if (!saved || typeof saved !== 'object') return null;
    const ids = new Set();
    const guests = cleanList(saved.guests).filter(({ id, name }) => {
        if (!Number.isSafeInteger(id) || id <= 0 || ids.has(id) || !cleanText(name, 200).trim()) return false;
        ids.add(id);
        return true;
    }).map(guest => ({ id: guest.id, name: cleanText(guest.name, 200), ...cleanPaid(guest) }));

    const items = cleanList(saved.items).map(item => {
        const price = cleanAmount(item.price);
        const quantity = Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 99 ? item.quantity : 1;
        return {
            name: cleanText(item.name, 200),
            price,
            unit: cleanAmount(item.unit) ?? (price === null ? null : roundMoney(price / quantity)),
            quantity,
            unsure: item.unsure === true,
            guests: (Array.isArray(item.guests) ? item.guests : []).filter(id => ids.has(id)),
        };
    });
    if (!items.some(item => item.name.trim() || item.price > 0)) return null;

    const isChecked = items.every(item => item.name.trim() && item.price !== null);
    const printed = ['subtotal', 'service', 'tax', 'discount', 'delivery', 'tip']
        .map(kind => [kind, cleanAmount(saved.printed?.[kind]) || null]);
    return {
        receipt: {
            ...emptyReceipt(),
            step: saved.step === 'assign' && isChecked ? 'assign' : 'review',
            readOnDevice: saved.readOnDevice === true,
            items,
            total: cleanAmount(saved.total) || null,
            printed: Object.fromEntries(printed),
            guests,
        },
    };
}

// ---- On screen ----

function tellBackup(texts, failed = false) {
    backupMessage = { texts, failed };
    renderBills();
}

function renderBackup(bills) {
    const last = lastBackup();
    $('saveBackupBtn').hidden = bills.length === 0;
    $('backupActions').classList.toggle('has-1', bills.length === 0);
    $('backupNote').textContent = bills.length === 0 ? t('backupNoteEmpty') :
        last ? t('backupLast', billDate(last), bills.filter(bill => bill.id > last).length) : t('backupNote');

    $('backupStatus').hidden = !backupMessage;
    if (!backupMessage) return;
    $('backupStatus').textContent = backupMessage.texts.map(text => t(...text)).join(' ');
    $('backupStatus').classList.toggle('is-warning', backupMessage.failed);
}

function setUpBackup() {
    $('saveBackupBtn').addEventListener('click', saveBackup);
    $('restoreBackupBtn').addEventListener('click', () => {
        keepPageOpen = true;
        $('backupInput').click();
    });
    $('backupInput').addEventListener('cancel', () => { keepPageOpen = false; });
    $('backupInput').addEventListener('change', event => {
        keepPageOpen = false;
        const [file] = event.target.files;
        if (file) restoreBackup(file);
        event.target.value = ''; // So the same file can be chosen again
    });
}
