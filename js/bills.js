// Keeping bills on the device: the open ones, and a list of all the others. Nothing is deleted unless you delete it.
// Loaded before the script in index.html, and uses its helpers ($, t, roundMoney and so on).

const BILLS_TEXT = {
    en: {
        newBill: 'New bill',
        savedNote: 'This bill is saved on its own. You\'ll find it in "Saved bills".',
        billsTitle: 'Saved bills',
        noBills: 'No saved bills yet.',
        billsNote: 'They stay on this device until you delete them. Removing the app or clearing its data deletes them too.',
        billsNoteBrowser: 'They stay on this device until you delete them. Open Splitify from your home screen: in the browser, they may be deleted after a week without using it.',
        billsProblem: 'The last changes couldn\'t be saved. The browser has no room left, or it blocks saving.',
        receiptBill: 'Receipt',
        billLeft: amount => `${amount} still owed`,
        billPaidBack: 'Everyone has paid back',
        openBill: 'Open',
        openFailed: 'This bill couldn\'t be opened.',
        confirmDeleteBill: 'Delete this bill? You can\'t undo this.',
        confirmUnfinished: 'The person you\'re adding or editing isn\'t saved yet. Continue without saving?',
        confirmLose: 'This bill couldn\'t be saved, so it will be lost. Continue?',
    },
    ar: {
        newBill: 'فاتورة جديدة',
        savedNote: 'الفاتورة دي بتتحفظ لوحدها، وهتلاقيها في "فواتيري".',
        billsTitle: 'فواتيري',
        noBills: 'مفيش فواتير محفوظة لسه.',
        billsNote: 'بتفضل على جهازك لحد ما تمسحها بنفسك. لو حذفت التطبيق أو مسحت بياناته هتتمسح معاه.',
        billsNoteBrowser: 'بتفضل على جهازك لحد ما تمسحها بنفسك. افتح Splitify من الأيقونة على الشاشة الرئيسية، لأن المتصفح ممكن يمسحها لو ما استخدمتوش أسبوع.',
        billsProblem: 'آخر تعديلات لم تُحفظ. مفيش مساحة في المتصفح، أو الحفظ مقفول.',
        receiptBill: 'فاتورة',
        billLeft: amount => `باقي ${amount}`,
        billPaidBack: 'الكل حوّل',
        openBill: 'فتح',
        openFailed: 'الفاتورة دي لم تفتح.',
        confirmDeleteBill: 'تمسح الفاتورة دي؟ مش هتقدر ترجعها.',
        confirmUnfinished: 'الشخص اللي بتضيفه أو بتعدله لسه ما اتحفظش. تكمل من غير حفظ؟',
        confirmLose: 'الفاتورة دي لم تُحفظ وهتضيع. تكمل؟',
    },
};

const PAGE_KEY = 'splitify-page';
const BILLS_KEY = 'splitify-bills';
const MODES = { order: 'modeIndividual', equal: 'modeEqual', receipt: 'modeReceipt' };
const TYPED_FIELDS = ['personName', 'itemPrice', 'totalBillAmount', 'numPeople'];

let shownMode = 'order';
let billIds = { order: null, equal: null, receipt: null }; // The saved bill that is open in each mode
let saveTimer = null;
let savedPage = null; // What this tab saved last
let saveFailed = false;
let drawnBills = '';

// A bill and its fees stay together. Fees typed before there is a bill go along to the next mode
function changeMode() {
    const last = shownMode;
    const fees = readFees();
    const isEmpty = mode => !hasBill(mode) && !(mode === 'receipt' && receipt.status);
    modeFees[last] = fees;
    shownMode = Object.keys(MODES).find(mode => $(MODES[mode]).checked);
    if (isEmpty(last) && isEmpty(shownMode)) modeFees[last] = null;
    else if (modeFees[shownMode]) showFees(modeFees[shownMode]);
    else if (last === 'receipt') showFees(DEFAULT_FEES); // What was shown came from that receipt
    else showFees({ ...fees, deliveryAmount: '', discountAmount: '', tipAmount: '' }); // Those belong to the other bill
    render();
}

// ---- Turning a bill into something that can be saved, and back ----

const hasBill = mode => ({
    order: people.length > 0,
    equal: equalBill !== null,
    receipt: receipt.items.some(item => item.name.trim() || item.price > 0),
}[mode]);

const packReceipt = () => ({
    ...receipt,
    status: null,
    error: '',
    items: receipt.items.map(item => ({ ...item, guests: [...item.guests] })),
});

const unpackReceipt = saved => ({
    ...emptyReceipt(),
    ...saved,
    items: saved.items.map(item => ({ ...item, guests: new Set(item.guests) })),
});

const firstFreeGuest = ({ guests }) => Math.max(0, ...guests.map(guest => guest.id)) + 1;

function billTotal(mode) {
    if (mode === 'order') return splitBill(people.map(person => person.amount)).totals.total;
    if (mode === 'equal') return calculateBill(equalBill.totalBill).total;
    return receiptTotal();
}

// Everyone's share, as in share.js. None while some of a receipt's items have nobody
function billShares(mode) {
    if (mode === 'equal') return equalShares(calculateBill(equalBill.totalBill).total);
    if (mode === 'order') {
        const { bills } = splitBill(people.map(person => person.amount));
        return people.map((person, index) => ({ name: person.name, total: bills[index].total, who: person }));
    }
    const { eaters, bills, unassigned } = billByPerson();
    return unassigned.length > 0 ? [] : eaters.map(({ name, who }, index) => ({ name, total: bills[index].total, who }));
}

// What the one who paid is still owed, or null while nobody has paid them back
function billLeft(mode) {
    const shares = payers[mode].name ? sharesToPayBack(billShares(mode), payers[mode]) : [];
    return shares.some(share => share.who.paid) ? sumLeft(shares) : null;
}

function packBill(mode, id) {
    const content = mode === 'order' ? { people } : mode === 'equal' ? { equalBill } : { receipt: packReceipt() };
    const [total, left] = withFees(mode, () => [billTotal(mode), billLeft(mode)]);
    return { id, mode, total, left, fees: feesOf(mode), payer: payers[mode], ...content };
}

// ---- Saving ----

// All saved bills, newest first. Null when they can't be read, so they are never overwritten by mistake
function loadBills() {
    try {
        return JSON.parse(localStorage.getItem(BILLS_KEY) || '[]').filter(bill => bill && Number.isFinite(bill.id));
    } catch {
        return null;
    }
}

function storeBills(bills) {
    try {
        const text = JSON.stringify(bills);
        if (text !== localStorage.getItem(BILLS_KEY)) localStorage.setItem(BILLS_KEY, text);
        return true;
    } catch {
        return false;
    }
}

// The list with the open bills added to it, or updated in it, and the ids they have there
function billsWithOpen(bills) {
    const list = [...bills];
    const ids = { order: null, equal: null, receipt: null }; // One emptied by hand lets go of its saved copy
    Object.keys(MODES).filter(hasBill).forEach(mode => {
        // The id is also when the bill was made
        ids[mode] = billIds[mode] ?? Math.max(Date.now(), ...list.map(bill => bill.id + 1));
        const index = list.findIndex(bill => bill.id === ids[mode]);
        if (index >= 0) list[index] = packBill(mode, ids[mode]);
        else list.unshift(packBill(mode, ids[mode]));
    });
    return { list, ids };
}

// Save the open bills in the list. Returns false if they couldn't be saved
function keepBills() {
    const bills = loadBills();
    const { list, ids } = billsWithOpen(bills || []);
    const isAnyOpen = Object.keys(MODES).some(hasBill);
    saveFailed = isAnyOpen && !(bills && storeBills(list));
    if (!saveFailed) billIds = ids;
    if (isAnyOpen && !saveFailed && bills.length === 0) protectBills();
    return !saveFailed;
}

// Ask the browser not to clear the bills when the device runs low on space
async function protectBills() {
    try {
        if (!(await navigator.storage.persisted())) await navigator.storage.persist();
    } catch { /* Not supported */ }
}

// The open page, including what is half typed, to carry on from after closing the app
function keepPage() {
    const page = JSON.stringify({
        mode: shownMode,
        people, currentItems, equalBill, editing, draft, billIds, payers, offeredGroup, equalNames,
        modeFees: { ...modeFees, [shownMode]: readFees() },
        typed: TYPED_FIELDS.map(id => $(id).value),
        receipt: packReceipt(),
    });
    try {
        localStorage.setItem(PAGE_KEY, page);
        savedPage = page;
    } catch { /* The open page still works */ }
}

// With Splitify open in two tabs, the other one may have saved something newer
function isOutdated() {
    try {
        const page = localStorage.getItem(PAGE_KEY);
        return page !== null && savedPage !== null && page !== savedPage;
    } catch {
        return false;
    }
}

function saveNow() {
    clearTimeout(saveTimer);
    const saved = keepBills();
    keepPage();
    renderBills();
    return saved;
}

function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 300);
}

// Runs once, before the page is drawn
function restorePage() {
    try {
        savedPage = localStorage.getItem(PAGE_KEY);
        const saved = JSON.parse(savedPage);
        if (!saved) return;
        // Check everything first, so a damaged copy changes nothing
        const savedReceipt = unpackReceipt(saved.receipt);
        const nextId = firstFreeGuest(savedReceipt);
        if (!MODES[saved.mode] || ![saved.people, saved.currentItems, saved.typed].every(Array.isArray)) throw new Error('damaged');

        ({ people, currentItems, equalBill, editing, draft, offeredGroup = '', equalNames = [] } = saved);
        if (equalBill) equalBill = { people: [], ...equalBill }; // An older version didn't save any
        billIds = { ...billIds, ...saved.billIds };
        payers = { ...payers, ...saved.payers };
        modeFees = { ...modeFees, ...saved.modeFees };
        receipt = savedReceipt;
        nextGuestId = nextId;
        shownMode = saved.mode;
        showFees(modeFees[shownMode]);
        TYPED_FIELDS.forEach((id, index) => { $(id).value = saved.typed[index]; });
    } catch {
        try { localStorage.removeItem(PAGE_KEY); } catch { /* Nothing to remove */ }
    }
}

// ---- Starting, opening and deleting bills ----

// Before leaving the bill in this mode: it has to be saved, and so does the person in the form
function mayLeave(mode) {
    if (mode === 'order' && currentItems.length > 0 && !confirm(t('confirmUnfinished'))) return false;
    return saveNow() || confirm(t('confirmLose'));
}

// Empty one mode. What was in it stays in the list
function clearBill(mode) {
    billIds[mode] = null;
    payers[mode] = noPayer();
    if (mode === 'order') {
        people = [];
        editing = null;
        draft = null;
        fillForm({ name: '', items: [], price: '' });
    } else if (mode === 'equal') {
        equalBill = null;
        equalNames = [];
        $('totalBillAmount').value = '';
        $('numPeople').value = '2';
    } else {
        readingJob++;
        lastFile = null;
        receipt = emptyReceipt();
    }
}

function showFromTop() {
    closeBillsPage();
    render();
    document.querySelector('.modes').scrollIntoView({ block: 'start' });
    $(MODES[shownMode]).focus({ preventScroll: true });
}

function startNewBill() {
    if (!mayLeave(shownMode)) return;
    clearBill(shownMode);
    showFees(DEFAULT_FEES); // The others belonged to the last bill
    showFromTop();
}

const modeOfBill = id => Object.keys(MODES).find(mode => billIds[mode] === id);

function openBill(id) {
    // Still open in one of the modes, maybe with something half typed: go there
    if (modeOfBill(id)) {
        $(MODES[modeOfBill(id)]).checked = true;
        changeMode();
        showFromTop();
        return;
    }
    const saved = (loadBills() || []).find(bill => bill.id === id);
    if (!saved || !MODES[saved.mode] || !mayLeave(saved.mode)) return;
    const { mode, fees, payer } = saved;
    try {
        // Unpack before clearing, so a damaged bill changes nothing
        if (mode === 'order') {
            const opened = [...saved.people];
            clearBill(mode);
            people = opened;
        } else if (mode === 'equal') {
            const { totalBill, numPeople, people: named = [] } = saved.equalBill;
            clearBill(mode);
            equalBill = { totalBill, numPeople, people: named };
            equalNames = named.map(person => person.name);
            $('totalBillAmount').value = totalBill;
            $('numPeople').value = numPeople;
        } else {
            const opened = unpackReceipt(saved.receipt);
            const nextId = firstFreeGuest(opened);
            clearBill(mode);
            receipt = opened;
            nextGuestId = nextId;
        }
    } catch {
        alert(t('openFailed'));
        return;
    }
    billIds[mode] = id;
    payers[mode] = { ...noPayer(), ...payer };
    if (mode !== shownMode) modeFees[shownMode] = readFees();
    shownMode = mode;
    $(MODES[mode]).checked = true;
    showFees(fees);
    showFromTop();
}

function deleteBill(id) {
    const bills = loadBills();
    if (!bills || !confirm(t('confirmDeleteBill'))) return;
    storeBills(bills.filter(bill => bill.id !== id));
    const mode = modeOfBill(id);
    if (mode) {
        clearBill(mode);
        modeFees[mode] = null;
        if (mode === shownMode) showFees(DEFAULT_FEES);
        render();
    }
    saveNow(); // Tries again, in case there was no room before
}

// ---- The list ----

const joinNames = names => names.join(lang === 'ar' ? '، ' : ', ');

// Who was there, or the first things on the receipt when nobody has been added yet
function billTitle({ mode, people: added, equalBill: equal, receipt: scanned }) {
    const named = (mode === 'order' ? added : mode === 'equal' ? equal.people : scanned.guests) || [];
    if (mode === 'equal' && named.length === 0) return t('splitBetween', equal.numPeople);
    const list = named.length > 0 ? named : scanned.items.filter(item => item.name.trim()).slice(0, 2);
    return joinNames(list.map(each => each.name)) || t('receiptBill');
}

const billDate = id => new Date(id).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB',
    { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

// The list is only put on the page while the page is open and unlocked
function renderBills() {
    $('billsProblem').hidden = !saveFailed;
    renderLock();
    const bills = isPageOpen() && pageStep() === 'bills' ? loadBills() || [] : [];
    renderBackup(bills);
    $('billsCard').hidden = bills.length === 0;
    $('noBills').hidden = bills.length > 0;
    $('billsNote').hidden = bills.length === 0;

    const drawn = bills.map(bill => {
        let title;
        try { title = billTitle(bill); } catch { title = t('receiptBill'); }
        const left = bill.left > 0 ? `<small class="is-owed">${t('billLeft', formatMoney(bill.left))}</small>` :
            bill.left === 0 ? `<small>${t('billPaidBack')}</small>` : '';
        return `
            <li class="line">
                <button class="button-minus" type="button" data-delete-bill="${bill.id}" aria-label="${escapeAttribute(t('removeNamed', `${title}, ${billDate(bill.id)}`))}"></button>
                <button class="bill-open" type="button" data-open-bill="${bill.id}">
                    <span class="bill-name"><span class="sr-only">${t('openBill')} </span><bdi>${escapeHtml(title)}</bdi><small>${billDate(bill.id)}</small>${left}</span>
                    <span class="amount">${formatMoney(Number(bill.total) || 0)}</span>
                </button>
            </li>
        `;
    }).join('');
    if (drawn === drawnBills) return;
    drawnBills = drawn;
    $('billsList').innerHTML = drawn;
}

function setUpBills() {
    restorePage();
    $(MODES[shownMode]).checked = true;

    // Safari clears a site it hasn't seen used for a week, but not an app on the home screen
    const inSafari = navigator.vendor.startsWith('Apple') && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches;
    $('billsNote').dataset.i18n = inSafari ? 'billsNoteBrowser' : 'billsNote';
    if ((loadBills() || []).length > 0) protectBills();

    document.addEventListener('input', saveSoon);
    // Phones can close a page without warning once it's in the background
    const leave = () => { if (!isOutdated()) saveNow(); };
    const comeBack = () => { if (!document.hidden && !receipt.status && isOutdated()) location.reload(); };
    document.addEventListener('visibilitychange', () => (document.hidden ? leave() : comeBack()));
    window.addEventListener('pagehide', leave);
    window.addEventListener('focus', comeBack);

    Object.values(MODES).forEach(id => $(id).addEventListener('change', changeMode));
    $('newBillBtn').addEventListener('click', startNewBill);
    $('startOverReviewBtn').addEventListener('click', startNewBill);
    $('billsList').addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        if (button.dataset.openBill) openBill(Number(button.dataset.openBill));
        if (button.dataset.deleteBill) deleteBill(Number(button.dataset.deleteBill));
    });
}
