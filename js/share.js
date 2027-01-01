// Sending the bill to friends, telling them who paid it, and keeping track of who has paid them back.
// Loaded before the script in index.html, and uses its helpers ($, t, formatMoney and so on).

const SHARE_TEXT = {
    en: {
        shareTitle: 'Send the bill',
        payerTitle: 'Who paid the bill?',
        instapay: 'InstaPay',
        instapayPlaceholder: 'Number, address or link',
        instapayNote: 'Added to the messages, so everyone knows where to send the money. It\'s remembered on this device only.',
        sendWhatsApp: 'Send on WhatsApp',
        shareOther: 'Share another way',
        copyText: 'Copy the text',
        copied: 'Copied',
        copyFailed: 'Couldn\'t copy',
        shareBlocked: 'Choose who had every item first, then send the bill.',
        send: 'Send',
        messageTitle: 'The bill',
        messageShare: name => `${name}'s share`,
        messagePayTo: 'Send the money to',
        messagePaid: '(paid)',
        messageLeft: amount => `(${amount} left)`,
        paidTitle: 'Who has paid back?',
        paidTip: 'Tap everyone who has paid their share.',
        paidPart: (paid, left) => `Paid ${paid}, ${left} left`,
        paidExtra: (paid, extra) => `Paid ${paid}, ${extra} too much`,
        paidLeft: (count, amount) => `${amount} still owed by ${count} ${count === 1 ? 'person' : 'people'}.`,
        paidAll: 'Everyone has paid back.',
    },
    ar: {
        shareTitle: 'إرسال الحساب',
        payerTitle: 'مين دفع الفاتورة؟',
        instapay: 'InstaPay',
        instapayPlaceholder: 'رقم أو عنوان أو لينك',
        instapayNote: 'بيتضاف للرسايل عشان الكل يعرف يحوّل لمين، ومحفوظ على جهازك بس.',
        sendWhatsApp: 'إرسال على واتساب',
        shareOther: 'مشاركة بطريقة أخرى',
        copyText: 'نسخ النص',
        copied: 'تم النسخ',
        copyFailed: 'لم يتم النسخ',
        shareBlocked: 'وزّع كل الأصناف الأول، وبعدها ابعت الحساب.',
        send: 'إرسال',
        messageTitle: 'حساب الفاتورة',
        messageShare: name => `نصيب ${name}`,
        messagePayTo: 'التحويل إلى',
        messagePaid: '(مدفوع)',
        messageLeft: amount => `(باقي ${amount})`,
        paidTitle: 'مين حوّل ومين لسه؟',
        paidTip: 'دوس على كل واحد حوّل نصيبه.',
        paidPart: (paid, left) => `حوّل ${paid}، وباقي ${left}`,
        paidExtra: (paid, extra) => `حوّل ${paid}، وليه ${extra}`,
        paidLeft: (count, amount) => `باقي ${amount} من ${arabicPeople(count)}.`,
        paidAll: 'الكل حوّل.',
    },
};

// ---- Who paid, and so who gets the money ----

const ACCOUNTS_KEY = 'splitify-instapay';
const noPayer = () => ({ name: '', account: '' });

let payers = { order: noPayer(), equal: noPayer(), receipt: noPayer() }; // Each bill has its own
let accounts = new Map(); // InstaPay details of everyone who paid before, by name
let payerNames = []; // The people to choose from, as shown

const accountKey = name => name.trim().toLowerCase();

// Never keep the details of the person before: money could go to the wrong one
function choosePayer(name) {
    payers[shownMode] = { name, account: accounts.get(accountKey(name)) || '' };
}

function setAccount(account) {
    const payer = payers[shownMode];
    payer.account = account;
    if (account.trim()) accounts.set(accountKey(payer.name), account.trim());
    else accounts.delete(accountKey(payer.name));
    storeAccounts();
}

function storeAccounts() {
    try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts])); } catch { /* Not remembered, but still used */ }
}

// The people in the bill can change after choosing who paid
function checkPayer(names) {
    if (!names.includes(payers[shownMode].name)) payers[shownMode] = noPayer();
}

function renamePayer(from, to) {
    const payer = payers[shownMode];
    if (payer.name !== from) return;
    payer.name = to;
    setAccount(payer.account);
}

// ---- Who has paid them back ----

// A share is { name, total, who }. `who` is that person in the bill, and `who.paid` is how much they have paid back:
// an amount, because their share can still change after that

let paidShares = []; // As listed on screen

const CHECK_ICON = '<svg viewBox="0 0 24 24"><path d="M5.5 12.5l4.5 4.5 8.5-10"/></svg>';

// Two people can have the same name. Then the first of them is the one who paid
const shareOfPayer = (shares, payer) => shares.find(share => share.name === payer.name);

const sharesToPayBack = (shares, payer) =>
    shares.filter(share => share !== shareOfPayer(shares, payer) && (share.total > 0 || share.who.paid));

// What is left of someone's share. Less than 0 when they paid too much. Rounding can leave a few piastres, so those don't count
function leftToPay({ total, who }) {
    const left = roundMoney(total - (who.paid || 0));
    return Math.abs(left) < 0.05 ? 0 : left;
}

const isPaidBack = share => !!share.who.paid && leftToPay(share) <= 0;

const sumLeft = shares => roundMoney(shares.reduce((sum, share) => sum + Math.max(0, leftToPay(share)), 0));

function renderPaidBack(shares) {
    const payer = payers[shownMode];
    paidShares = payer.name.trim() ? sharesToPayBack(shares, payer) : [];
    $('paidBox').hidden = paidShares.length === 0;
    $('paidList').innerHTML = paidShares.map((share, index) => {
        const { name, total, who } = share;
        const left = leftToPay(share);
        const note = !who.paid || left === 0 ? '' :
            t(left > 0 ? 'paidPart' : 'paidExtra', formatMoney(who.paid), formatMoney(Math.abs(left)));
        return `
            <li class="line">
                <button class="bill-open" type="button" role="checkbox" aria-checked="${isPaidBack(share) ? 'true' : who.paid ? 'mixed' : 'false'}" data-paid-back="${index}">
                    <span class="check" aria-hidden="true">${CHECK_ICON}</span>
                    <span class="bill-name"><bdi>${escapeHtml(name)}</bdi>${note ? `<small>${note}</small>` : ''}</span>
                    <span class="amount">${formatMoney(total)}</span>
                </button>
            </li>
        `;
    }).join('');

    const owing = paidShares.filter(share => !isPaidBack(share));
    $('paidStatus').textContent = owing.length === 0 ? t('paidAll') : t('paidLeft', owing.length, formatMoney(sumLeft(owing)));
}

// Marks someone as having paid exactly their share, or takes that mark away
function togglePaidBack(index) {
    const share = paidShares[index];
    if (isPaidBack(share) && leftToPay(share) === 0) delete share.who.paid;
    else share.who.paid = share.total;
    render();
    $('paidList').children[index]?.querySelector('button').focus({ preventScroll: true });
}

// ---- Messages ----

let shareMessage = ''; // The whole bill, as the buttons send it

// Names can be in the other language, so mark the direction to keep the amounts in place
function messageLine(label, value) {
    const mark = lang === 'ar' ? '\u200f' : '\u200e';
    return `${mark}${label}:${mark} ${value}`;
}

function payLines() {
    const name = payers[shownMode].name.trim();
    const account = payers[shownMode].account.trim();
    if (!name) return [];
    const isBareLink = /^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+\//i.test(account);
    return [
        '',
        messageLine(t('messagePayTo'), name),
        ...(account ? [messageLine(t('instapay'), isBareLink ? `https://${account}` : account)] : []),
    ];
}

// Someone's share, and whether they have paid it back
function shareAmount(share) {
    const { name } = payers[shownMode];
    const note = !name || !share.who.paid ? '' :
        isPaidBack(share) ? ` ${t('messagePaid')}` : ` ${t('messageLeft', formatMoney(leftToPay(share)))}`;
    return formatMoney(share.total) + note;
}

// `lines` are [label, amount] pairs. Service, tax and rounding of 0 are left out
function personMessage(share) {
    const { name, lines } = share;
    return [
        messageLine(t('messageShare', name), shareAmount(share)),
        '',
        ...lines.filter(([, amount]) => amount !== 0).map(([label, amount]) => messageLine(label, formatMoney(amount))),
        ...(name === payers[shownMode].name || isPaidBack(share) ? [] : payLines()),
    ].join('\n');
}

function billMessage(shares, total) {
    const paid = shareOfPayer(shares, payers[shownMode]);
    return [
        t('messageTitle'),
        '',
        ...shares.map(share => messageLine(share.name,
            share === paid ? `${formatMoney(share.total)} ${t('messagePaid')}` : shareAmount(share))),
        '',
        messageLine(t('grandTotal'), formatMoney(total)),
        ...payLines(),
    ].join('\n');
}

function equalMessage(perPerson, notes, total) {
    return [
        messageLine(t('eachPays'), formatMoney(perPerson)),
        ...notes,
        '',
        messageLine(t('grandTotal'), formatMoney(total)),
        ...payLines(),
    ].join('\n');
}

const whatsAppLink = message => `https://wa.me/?text=${encodeURIComponent(message)}`;

function sendButton(person) {
    return `<a class="button-row button-edit" href="${whatsAppLink(personMessage(person))}" target="_blank" rel="noopener">${t('send')}<span class="sr-only"> ${escapeHtml(person.name)}</span></a>`;
}

// ---- The "Send the bill" box ----

// Pass the message to show the box, or '' when the bill isn't ready to send. Without either, the box is hidden.
// `names` are the people to choose who paid from. Without them, the name is typed
function renderShare(message, names, shares = []) {
    renderPaidBack(shares);
    $('shareBox').hidden = message === undefined;
    if (message === undefined) return;

    const { name, account } = payers[shownMode];
    payerNames = [...new Set(names)];
    $('payerPick').hidden = !names;
    $('payerChips').innerHTML = payerNames.map((each, index) =>
        `<button class="chip" type="button" dir="auto" data-payer="${index}" aria-pressed="${each === name}">${escapeHtml(each)}</button>`).join('');
    $('payerLine').hidden = !!names;
    $('payerField').value = names ? '' : name;
    $('instapayLine').hidden = !name.trim();
    $('instapayNote').hidden = !name.trim();
    $('instapayField').value = account;

    shareMessage = message;
    $('shareButtons').hidden = !message;
    $('shareBlocked').hidden = !!message;
    $('whatsAppBtn').href = whatsAppLink(message);
    $('shareOtherBtn').textContent = t(navigator.share ? 'shareOther' : 'copyText');
}

async function shareAnotherWay() {
    const button = $('shareOtherBtn');
    if (navigator.share) {
        await navigator.share({ text: shareMessage }).catch(() => {}); // Closed without choosing an app
        return;
    }
    const done = await navigator.clipboard.writeText(shareMessage).then(() => true, () => false);
    button.textContent = t(done ? 'copied' : 'copyFailed');
    setTimeout(() => { button.textContent = t('copyText'); }, 2000);
}

function setUpShare() {
    try { accounts = new Map(JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]')); } catch { /* Nothing remembered */ }

    $('payerChips').addEventListener('click', event => {
        const chip = event.target.closest('[data-payer]');
        if (!chip) return;
        const index = chip.dataset.payer;
        const name = payerNames[index];
        choosePayer(name === payers[shownMode].name ? '' : name); // Tap again to undo
        render();
        $('payerChips').children[index].focus({ preventScroll: true });
    });
    $('payerField').addEventListener('input', () => {
        choosePayer($('payerField').value);
        render();
    });
    $('instapayField').addEventListener('input', () => {
        setAccount($('instapayField').value);
        render();
    });
    $('shareOtherBtn').addEventListener('click', shareAnotherWay);
    $('paidList').addEventListener('click', event => {
        const button = event.target.closest('[data-paid-back]');
        if (button) togglePaidBack(Number(button.dataset.paidBack));
    });
}
