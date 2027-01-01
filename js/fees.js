// What is added to the items or taken off them: service, tax, discount, delivery and tip.
// Loaded before the script in index.html, and uses its helpers ($, t, roundMoney, row and so on).

const FEES_TEXT = {
    en: {
        orderType: 'Where you ordered',
        dineIn: 'At the restaurant',
        homeDelivery: 'Delivery',
        serviceAndTax: 'Service, tax and extras',
        service: 'Service',
        tax: 'Tax',
        servicePercent: 'Service percentage',
        taxPercent: 'Tax percentage',
        includeService: 'Include service',
        includeTax: 'Include tax',
        deliveryFee: 'Delivery fee',
        discount: 'Discount',
        tip: 'Tip',
        feesNote: 'These are shared by what each person ordered.',
    },
    ar: {
        orderType: 'مكان الطلب',
        dineIn: 'في المطعم',
        homeDelivery: 'توصيل',
        serviceAndTax: 'الخدمة والضريبة والإضافات',
        service: 'الخدمة',
        tax: 'الضريبة',
        servicePercent: 'نسبة الخدمة',
        taxPercent: 'نسبة الضريبة',
        includeService: 'إضافة الخدمة',
        includeTax: 'إضافة الضريبة',
        deliveryFee: 'رسوم التوصيل',
        discount: 'الخصم',
        tip: 'البقشيش',
        feesNote: 'كل ده بيتقسم لوحده على كل واحد حسب طلبه.',
    },
};

const DEFAULT_FEES = {
    servicePercent: '12', taxPercent: '14', serviceToggle: true, taxToggle: true, // What most restaurants add
    isDelivery: false, deliveryAmount: '', discountAmount: '', tipAmount: '',
};
const FEE_FIELDS = ['servicePercent', 'taxPercent', 'deliveryAmount', 'discountAmount', 'tipAmount'];

let modeFees = { order: null, equal: null, receipt: null }; // For the modes that aren't on screen
let feesInUse = null; // Set only while working on a bill that isn't on screen

// ---- Fees belong to a bill, so each mode has its own ----

const readFees = () => ({
    ...Object.fromEntries(FEE_FIELDS.map(id => [id, $(id).value])),
    serviceToggle: $('serviceToggle').checked,
    taxToggle: $('taxToggle').checked,
    isDelivery: $('deliveryOrder').checked,
});

// Bills saved by an older version don't have all of them
function showFees(fees) {
    const shown = { ...DEFAULT_FEES, ...fees };
    FEE_FIELDS.forEach(id => {
        // Setting the same value in the field being typed in could drop a decimal point that was just typed
        if ($(id) !== document.activeElement || $(id).value !== shown[id]) $(id).value = shown[id];
    });
    $('serviceToggle').checked = shown.serviceToggle;
    $('taxToggle').checked = shown.taxToggle;
    $(shown.isDelivery ? 'deliveryOrder' : 'dineInOrder').checked = true;
}

const feesOf = mode => (mode === shownMode ? readFees() : modeFees[mode] || DEFAULT_FEES);

// Work with the fees of a mode, even while another one is on screen
function withFees(mode, action) {
    if (mode === shownMode) return action();
    modeFees[mode] = { ...feesOf(mode) };
    feesInUse = modeFees[mode];
    try {
        return action();
    } finally {
        feesInUse = null;
    }
}

function changeFees(changes) {
    if (feesInUse) Object.assign(feesInUse, changes);
    else showFees({ ...readFees(), ...changes });
}

// ---- Adding up a bill ----

// Read a percentage, or 0 when its switch is off
function getPercent(name) {
    const fees = feesInUse || readFees();
    return fees[name + 'Toggle'] ? (parseFloat(fees[name + 'Percent']) || 0) : 0;
}

// The amounts that are typed for the whole bill
function getExtras(subtotal) {
    const fees = feesInUse || readFees();
    const amount = value => Math.max(0, roundMoney(parseFloat(value) || 0));
    return {
        discount: Math.min(subtotal, amount(fees.discountAmount)),
        delivery: fees.isDelivery ? amount(fees.deliveryAmount) : 0,
        tip: amount(fees.tipAmount),
    };
}

// The discount comes off first, then service is added, and tax is applied after service
function calculateBill(subtotal, { discount, delivery, tip } = getExtras(subtotal)) {
    const net = roundMoney(subtotal - discount);
    const service = roundMoney(net * (getPercent('service') / 100));
    const tax = roundMoney((net + service) * (getPercent('tax') / 100));
    return { subtotal, discount, service, tax, delivery, tip, total: roundMoney(net + service + tax + delivery + tip) };
}

// Everyone's bill. Each one's part of the discount, delivery and tip follows what they ordered.
// `whole` is the subtotal of the full bill, which is more than theirs while some items have nobody
function splitBill(subtotals, whole = sumItems(subtotals)) {
    const covered = whole > 0 ? sumItems(subtotals) / whole : 1;
    const parts = Object.entries(getExtras(whole)).map(([kind, amount]) => [kind, spreadMoney(amount * covered, subtotals)]);
    const bills = subtotals.map((subtotal, index) =>
        calculateBill(subtotal, Object.fromEntries(parts.map(([kind, amounts]) => [kind, amounts[index]]))));
    const totals = { subtotal: 0, discount: 0, service: 0, tax: 0, delivery: 0, tip: 0, total: 0 };
    bills.forEach(bill => {
        Object.keys(totals).forEach(key => { totals[key] = roundMoney(totals[key] + bill[key]); });
    });
    return { bills, totals };
}

// Divide an amount by how much each one has, so that the parts always add up to it
function spreadMoney(amount, shares) {
    const sizes = shares.some(share => share > 0) ? shares : shares.map(() => 1);
    const sum = sizes.reduce((all, size) => all + size, 0);
    const piastres = Math.round(Math.abs(amount) * 100);
    const exact = sizes.map(size => piastres * size / sum);
    const parts = exact.map(Math.floor);
    const left = piastres - parts.reduce((all, part) => all + part, 0);
    exact.map((value, index) => ({ index, rest: value - parts[index] }))
        .sort((a, b) => b.rest - a.rest)
        .slice(0, left)
        .forEach(({ index }) => { parts[index]++; });
    return parts.map(part => Math.sign(amount) * part / 100);
}

// ---- On screen ----

// What was added to the subtotal or taken off it, as [name, amount]. Those of 0 are left out
function billParts(bill, showPercent = false) {
    const named = kind => (showPercent ? `${t(kind)} (${getPercent(kind)}%)` : t(kind));
    return [
        [t('discount'), -bill.discount],
        [named('service'), bill.service],
        [named('tax'), bill.tax],
        [t('deliveryFee'), bill.delivery],
        [t('tip'), bill.tip],
        [t('rounding'), bill.rounding || 0],
    ].filter(([, amount]) => amount !== 0);
}

const partRows = (bill, showPercent) => billParts(bill, showPercent).map(([name, amount]) => row(name, amount)).join('');

function billRows(bill) {
    return row(t('subtotal'), bill.subtotal) + partRows(bill, true) + row(t('grandTotal'), bill.total, 'grand');
}

function renderFees() {
    ['service', 'tax'].forEach(name => {
        $(name + 'Toggle').closest('.fee').classList.toggle('is-off', !$(name + 'Toggle').checked);
    });
    $('deliveryLine').hidden = !$('deliveryOrder').checked;
    $('feesNote').hidden = shownMode === 'equal';
}

// Home orders don't have the restaurant's service. One read from a receipt stays as it is
function changeOrderType() {
    const isRead = shownMode === 'receipt' && receipt.total !== null;
    if (!isRead) $('serviceToggle').checked = !$('deliveryOrder').checked;
    render();
}

function setUpFees() {
    ['dineInOrder', 'deliveryOrder'].forEach(id => $(id).addEventListener('change', changeOrderType));
    ['serviceToggle', 'taxToggle'].forEach(id => $(id).addEventListener('change', render));
    $('discountAmount').addEventListener('input', () => { if (shownMode === 'receipt') fitPercents(); });
    FEE_FIELDS.forEach(id => $(id).addEventListener('input', render));
}
