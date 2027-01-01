// Groups of friends, so their names aren't typed again for every bill.
// Loaded before the script in index.html, and uses its helpers ($, t, setError and so on).

const GROUPS_TEXT = {
    en: {
        groupsTitle: 'Groups',
        saveAsGroup: 'Save as a group',
        newGroup: 'New group',
        editGroup: 'Edit the group',
        savedGroups: 'Your groups',
        groupName: 'Group name',
        groupNamePlaceholder: 'Such as Friends',
        saveGroup: 'Save the group',
        groupsNote: 'Your groups show next to the names in every bill, so you don\'t type them again. They\'re saved on this device only.',
        groupNameError: 'Enter a name for the group.',
        groupNameTaken: 'You already have a group with that name.',
        groupTooSmall: 'Add at least 2 names.',
        groupNotSaved: 'The group couldn\'t be saved. The browser has no room left, or it blocks saving.',
        confirmDeleteGroup: name => `Delete the group "${name}"? Your bills stay as they are.`,
        personNumber: number => `Person ${number}`,
        tooManyNames: 'There are more names than people. Remove whoever isn\'t there.',
    },
    ar: {
        groupsTitle: 'المجموعات',
        saveAsGroup: 'حفظ كمجموعة',
        newGroup: 'مجموعة جديدة',
        editGroup: 'تعديل المجموعة',
        savedGroups: 'مجموعاتك',
        groupName: 'اسم المجموعة',
        groupNamePlaceholder: 'زي الشلة أو الشغل',
        saveGroup: 'حفظ المجموعة',
        groupsNote: 'مجموعاتك بتظهر عند الأسامي في كل فاتورة، عشان ما تكتبهاش تاني. ومحفوظة على جهازك بس.',
        groupNameError: 'اكتب اسم المجموعة.',
        groupNameTaken: 'عندك مجموعة بالاسم ده.',
        groupTooSmall: 'أضف اسمين على الأقل.',
        groupNotSaved: 'المجموعة لم تُحفظ. مفيش مساحة في المتصفح، أو الحفظ مقفول.',
        confirmDeleteGroup: name => `تمسح مجموعة "${name}"؟ فواتيرك هتفضل زي ما هي.`,
        personNumber: number => `شخص ${number}`,
        tooManyNames: 'الأسامي أكتر من العدد. شيل اسم اللي مش موجود.',
    },
};

const GROUPS_KEY = 'splitify-groups';
const SMALLEST_GROUP = 2;
const MOST_NAMED = 100; // In an equal split. Above it, only the number of people counts
const GROUP_BOXES = { order: 'orderGroups', equal: 'equalGroups', receipt: 'receiptGroups' };
const GROUP_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.1a6.5 6.5 0 0 1 3.5 5.9"/></svg>';

let offeredGroup = ''; // By order: the group whose names are there to tap
let equalNames = []; // Equally: the names from the chosen group
let groupDraft = { oldName: '', people: [] }; // The group in the form. A new one has no old name

const sameName = (a, b) => accountKey(a) === accountKey(b);
const isSameList = (a, b) => a.length === b.length && a.every(name => b.some(other => sameName(name, other)));

// ---- The saved groups, as { name, people }. `people` are their names ----

function loadGroups() {
    try {
        return JSON.parse(localStorage.getItem(GROUPS_KEY) || '[]').filter(group => group?.name && Array.isArray(group.people));
    } catch {
        return [];
    }
}

function storeGroups(groups) {
    try {
        localStorage.setItem(GROUPS_KEY, JSON.stringify(groups));
        return true;
    } catch {
        return false;
    }
}

// ---- Using a group in the open bill ----

// Two people can have the same name when splitting by order, but a name is in a group only once
function namesInBill() {
    const named = { order: people, receipt: receipt.guests }[shownMode];
    const names = named ? named.map(person => person.name) : equalNames;
    return names.filter((name, index) => names.findIndex(each => sameName(each, name)) === index);
}

const isChosen = ({ name, people: names }) => ({
    order: () => offeredGroup === name,
    equal: () => isSameList(equalNames, names),
    receipt: () => names.every(each => receipt.guests.some(guest => sameName(guest.name, each))),
}[shownMode]());

// A second tap takes the names away again, except the ones already in use in the bill
function chooseGroup(name) {
    const group = loadGroups().find(each => each.name === name);
    if (!group) return;
    const isSecondTap = isChosen(group);
    if (shownMode === 'order') offeredGroup = isSecondTap ? '' : group.name;
    else if (shownMode === 'receipt') (isSecondTap ? removeGuests : addGuests)(group.people);
    else if (isSecondTap) setEqualNames([], typedCount());
    else setEqualNames(group.people, group.people.length);
    render();
    [...$(GROUP_BOXES[shownMode]).querySelectorAll('[data-group]')]
        .find(chip => chip.dataset.group === name)?.focus({ preventScroll: true });
}

function addGuests(names) {
    names.filter(name => !receipt.guests.some(guest => sameName(guest.name, name)))
        .forEach(name => receipt.guests.push({ id: nextGuestId++, name }));
    setError('guestName', 'guestError', '');
}

function removeGuests(names) {
    const isInUse = ({ id, name, paid }) =>
        paid || name === payers.receipt.name || receipt.items.some(item => item.guests.has(id));
    receipt.guests = receipt.guests.filter(guest => !names.some(name => sameName(name, guest.name)) || isInUse(guest));
}

const typedCount = () => Math.max(1, parseInt($('numPeople').value, 10) || 1);

// An equal split doesn't need names, but with them everyone can be marked as paid. Like the amount and the number,
// they only go into the bill with the "Calculate" button, because they may be for the next one
function setEqualNames(names, count) {
    equalNames = [...names];
    $('numPeople').value = count;
    setError('numPeople', 'peopleError', '');
}

// The people of an equal split, or none without names. `before` are the ones it had, who may have paid already
function nameEqualPeople(count, before) {
    if (equalNames.length === 0 || count > MOST_NAMED) return [];
    return Array.from({ length: count }, (_, index) => {
        const name = equalNames[index] ?? t('personNumber', index + 1); // Someone besides the group
        return { ...before.find(person => sameName(person.name, name)), name };
    });
}

// ---- On the main page ----

function nameTags(names, kind) {
    return names.map((name, index) => `
        <li class="guest"><bdi>${escapeHtml(name)}</bdi>
            <button type="button" data-remove-${kind}="${index}" aria-label="${escapeAttribute(t('removeNamed', name))}">×</button>
        </li>
    `).join('');
}

function renderGroups() {
    const groups = loadGroups();
    const names = namesInBill();
    const canSave = names.length >= SMALLEST_GROUP && !groups.some(group => isSameList(group.people, names));
    $('savePeopleBtn').hidden = !canSave;
    $('saveGuestsBtn').dataset.i18n = canSave ? 'saveAsGroup' : 'groupsTitle';
    $('saveGuestsBtn').textContent = t($('saveGuestsBtn').dataset.i18n);

    const box = $(GROUP_BOXES[shownMode]);
    box.hidden = groups.length === 0 || (shownMode === 'order' && editing !== null);
    box.innerHTML = `
        <div class="chips" role="group" aria-label="${t('groupsTitle')}">
            ${groups.map(group => `<button class="chip chip-all" type="button" data-group="${escapeAttribute(group.name)}" aria-pressed="${isChosen(group)}">${GROUP_ICON}<bdi>${escapeHtml(group.name)}</bdi></button>`).join('')}
        </div>
        ${shownMode === 'order' ? offeredNames(groups) : ''}
    `;

    $('equalNames').hidden = equalNames.length === 0;
    $('equalNames').innerHTML = nameTags(equalNames, 'equal');
}

// By order: whoever in the group isn't in the bill yet
function offeredNames(groups) {
    const group = groups.find(each => each.name === offeredGroup);
    const names = (group?.people || []).filter(name => !people.some(person => sameName(person.name, name)));
    if (names.length === 0) return '';
    return `
        <div class="chips" role="group" aria-label="${escapeAttribute(offeredGroup)}">
            ${names.map(name => `<button class="chip" type="button" dir="auto" data-offered="${escapeAttribute(name)}">${escapeHtml(name)}</button>`).join('')}
        </div>
    `;
}

function useOfferedName(name) {
    $('personName').value = name;
    setError('personName', 'nameError', '');
    $('itemPrice').focus();
    saveSoon();
}

// ---- The "Groups" page ----

function openGroupsPage() {
    const groups = loadGroups();
    const names = namesInBill();
    const isSaved = groups.some(group => isSameList(group.people, names));
    fillGroupForm({ oldName: '', name: '', people: isSaved ? [] : names });
    showPage('groupsPage');
    scrollTo(0, 0);
    const isSaving = groupDraft.people.length >= SMALLEST_GROUP || groups.length === 0;
    $(isSaving ? 'groupName' : 'groupsPageTitle').focus({ preventScroll: true });
}

function closeGroupsPage() {
    if (!$('groupsPage').hidden) hidePage('groupsPage');
}

function fillGroupForm({ oldName, name, people: names }) {
    groupDraft = { oldName, people: [...names] };
    $('groupName').value = name;
    $('memberName').value = '';
    setError('groupName', 'groupNameError', '');
    setError('memberName', 'memberError', '');
    renderGroupsPage();
}

function renderGroupsPage() {
    const isNew = !groupDraft.oldName;
    $('groupFormTitle').dataset.i18n = isNew ? 'newGroup' : 'editGroup';
    $('groupFormTitle').textContent = t($('groupFormTitle').dataset.i18n);
    $('cancelGroupBtn').hidden = isNew;
    $('memberList').hidden = groupDraft.people.length === 0;
    $('memberList').innerHTML = nameTags(groupDraft.people, 'member');

    const groups = loadGroups();
    $('savedGroups').hidden = groups.length === 0;
    $('groupsList').innerHTML = groups.map(({ name, people: names }) => `
        <li class="line group-row">
            <button class="button-minus" type="button" data-delete-group="${escapeAttribute(name)}" aria-label="${escapeAttribute(t('removeNamed', name))}"></button>
            <span class="bill-name"><bdi>${escapeHtml(name)}</bdi><small>${escapeHtml(joinNames(names))}</small></span>
            <button class="link-button" type="button" data-edit-group="${escapeAttribute(name)}">${t('edit')}<span class="sr-only"> ${escapeHtml(name)}</span></button>
        </li>
    `).join('');
}

// Returns false if the name in the field can't be added
function addMember() {
    const name = $('memberName').value.trim();
    const isTaken = groupDraft.people.some(each => sameName(each, name));
    setError('memberName', 'memberError', !name ? 'nameError' : isTaken ? 'duplicateGuest' : '');
    if (!name || isTaken) return false;
    groupDraft.people.push(name);
    $('memberName').value = '';
    renderGroupsPage();
    return true;
}

function saveGroup(event) {
    event.preventDefault();
    if ($('memberName').value.trim() && !addMember()) return; // A name still in the field counts too

    const name = $('groupName').value.trim();
    const { oldName, people: names } = groupDraft;
    const groups = loadGroups();
    const isTaken = groups.some(group => group.name !== oldName && sameName(group.name, name));
    const isTooSmall = names.length < SMALLEST_GROUP;
    setError('memberName', 'memberError', isTooSmall ? 'groupTooSmall' : '');
    setError('groupName', 'groupNameError', !name ? 'groupNameError' : isTaken ? 'groupNameTaken' : '');
    if (!name || isTaken || isTooSmall) return;

    const index = groups.findIndex(group => group.name === oldName);
    groups.splice(index < 0 ? groups.length : index, 1, { name, people: names });
    if (!storeGroups(groups)) {
        setError('groupName', 'groupNameError', 'groupNotSaved');
        return;
    }
    if (oldName && offeredGroup === oldName) offeredGroup = name;
    closeGroupsPage();
}

function editGroup(name) {
    const group = loadGroups().find(each => each.name === name);
    if (!group) return;
    fillGroupForm({ oldName: name, ...group });
    scrollTo(0, 0);
    $('groupFormTitle').focus({ preventScroll: true });
}

function deleteGroup(name) {
    if (!confirm(t('confirmDeleteGroup', name))) return;
    storeGroups(loadGroups().filter(group => group.name !== name));
    if (offeredGroup === name) offeredGroup = '';
    if (groupDraft.oldName === name) fillGroupForm({ oldName: '', name: '', people: [] });
    else renderGroupsPage();
}

function setUpGroups() {
    window.addEventListener('popstate', closeGroupsPage);

    $('mainPage').addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        const { openGroups, group, offered, removeEqual } = button.dataset;
        if (openGroups !== undefined) openGroupsPage();
        if (group !== undefined) chooseGroup(group);
        if (offered !== undefined) useOfferedName(offered);
        if (removeEqual !== undefined) {
            const names = equalNames.filter((_, index) => index !== Number(removeEqual));
            setEqualNames(names, Math.max(1, names.length, typedCount() - 1));
            render();
        }
    });

    $('closeGroupsBtn').addEventListener('click', closeGroupsPage);
    $('groupForm').addEventListener('submit', saveGroup);
    $('addMemberBtn').addEventListener('click', () => {
        addMember();
        $('memberName').focus();
    });
    [['groupName', () => $('memberName').focus()], ['memberName', addMember]].forEach(([id, action]) => {
        $(id).addEventListener('keydown', event => {
            if (event.key !== 'Enter') return;
            event.preventDefault(); // Only the button saves the group
            action();
        });
    });
    $('cancelGroupBtn').addEventListener('click', () => fillGroupForm({ oldName: '', name: '', people: [] }));
    $('memberList').addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        groupDraft.people.splice(Number(button.dataset.removeMember), 1);
        renderGroupsPage();
    });
    $('groupsList').addEventListener('click', event => {
        const { editGroup: edited, deleteGroup: deleted } = event.target.closest('button')?.dataset || {};
        if (edited !== undefined) editGroup(edited);
        if (deleted !== undefined) deleteGroup(deleted);
    });
}
