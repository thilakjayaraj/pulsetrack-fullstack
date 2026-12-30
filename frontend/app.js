/* ==========================================================================
   SprintPulse — Live SPA Connected to Spring Boot 3 REST API (Unit 7 + 9.5)
   Pure Vanilla ES6+ JavaScript. Zero frameworks, zero libraries.
   ========================================================================== */

'use strict';

/* 1. Constants & Auth Storage Keys */
// Switch this single constant between local ('http://localhost:8080') and production.
const API_BASE_URL = 'https://sprintpulse-m76p.onrender.com';
const API_BASE = `${API_BASE_URL}/api`;
const TOKEN_KEY = 'sprintpulse_token';
const USER_KEY = 'sprintpulse_user';

/* 2. Application State */
const state = {
  currentUser: null,
  authMode: 'login', // 'login' | 'signup'
  filters: {
    status: 'ALL',
    priority: 'ALL',
    myIssuesOnly: false,
    memberId: null,
    memberName: ''
  },
  users: [],
  issues: [],
  allIssues: [],
  editingIssueId: null,
  isLoading: false
};

/* 3. Cached DOM References */
const dom = {
  // Global Error & Loading Banners
  errorBanner: document.getElementById('error-banner'),
  errorMessage: document.getElementById('error-message'),
  errorDismissBtn: document.getElementById('error-dismiss-btn'),
  loadingBanner: document.getElementById('loading-banner'),
  activeFilterBar: document.getElementById('active-filter-bar'),
  activeFilterLabel: document.getElementById('active-filter-label'),
  clearMemberFilterBtn: document.getElementById('clear-member-filter-btn'),

  // Top-level SPA Views
  landingView: document.getElementById('landing-view'),
  authView: document.getElementById('auth-view'),
  appView: document.getElementById('app-view'),

  // Landing View Controls
  landingLoginBtn: document.getElementById('landing-login-btn'),
  landingSignupBtn: document.getElementById('landing-signup-btn'),

  // Auth View Controls
  backToLandingBtn: document.getElementById('back-to-landing-btn'),
  tabLogin: document.getElementById('tab-login'),
  tabSignup: document.getElementById('tab-signup'),
  authForm: document.getElementById('auth-form'),
  nameFieldGroup: document.getElementById('name-field-group'),
  authName: document.getElementById('auth-name'),
  authEmail: document.getElementById('auth-email'),
  authPassword: document.getElementById('auth-password'),
  confirmPasswordFieldGroup: document.getElementById('confirm-password-field-group'),
  authConfirmPassword: document.getElementById('auth-confirm-password'),
  authSubmitBtn: document.getElementById('auth-submit-btn'),
  authLoadingNote: document.getElementById('auth-loading-note'),

  // Dashboard Header, Counters & Controls
  userName: document.getElementById('user-name'),
  userRole: document.getElementById('user-role'),
  countTotal: document.getElementById('count-total'),
  countOpen: document.getElementById('count-open'),
  countInProgress: document.getElementById('count-in-progress'),
  countResolved: document.getElementById('count-resolved'),
  filterStatus: document.getElementById('filter-status'),
  filterPriority: document.getElementById('filter-priority'),
  myIssuesBtn: document.getElementById('my-issues-btn'),
  membersBtn: document.getElementById('members-btn'),
  newIssueBtn: document.getElementById('new-issue-btn'),
  logoutBtn: document.getElementById('logout-btn'),

  // Kanban Board & Lane Count Badges
  kanbanBoard: document.querySelector('.kanban-board'),
  laneLists: {
    OPEN: document.querySelector('.kanban-column[data-status="OPEN"] .issue-list'),
    IN_PROGRESS: document.querySelector('.kanban-column[data-status="IN_PROGRESS"] .issue-list'),
    RESOLVED: document.querySelector('.kanban-column[data-status="RESOLVED"] .issue-list')
  },
  laneCounts: {
    OPEN: document.getElementById('lane-count-open'),
    IN_PROGRESS: document.getElementById('lane-count-in-progress'),
    RESOLVED: document.getElementById('lane-count-resolved')
  },

  // Create / Edit Issue Dialog
  issueModal: document.getElementById('issue-modal'),
  issueModalHeading: document.getElementById('issue-modal-heading'),
  issueForm: document.getElementById('issue-form'),
  issueTitle: document.getElementById('issue-title'),
  issueDescription: document.getElementById('issue-description'),
  issuePriority: document.getElementById('issue-priority'),
  issueAssignee: document.getElementById('issue-assignee'),
  cancelIssueBtn: document.getElementById('cancel-issue-btn'),
  createIssueSubmitBtn: document.getElementById('create-issue-submit-btn'),

  // Members Directory Dialog
  membersModal: document.getElementById('members-modal'),
  membersList: document.getElementById('members-list'),
  closeMembersBtn: document.getElementById('close-members-btn')
};

/* 4. Banner & Loading Helpers */
function showError(message) {
  dom.errorMessage.textContent = message;
  dom.errorBanner.hidden = false;
}

function hideError() {
  dom.errorMessage.textContent = '';
  dom.errorBanner.hidden = true;
}

function setLoading(loading, text = 'Loading sprint issues… (first request may take ~50s as Render wakes up)') {
  state.isLoading = loading;
  dom.loadingBanner.textContent = text;
  dom.loadingBanner.hidden = !loading;
}

function setAuthLoading(loading, text = '') {
  dom.authLoadingNote.textContent = text;
  dom.authLoadingNote.hidden = !loading;
}

function formatErrorResponse(data, fallbackStatus) {
  if (!data) {
    return `Request failed (HTTP ${fallbackStatus}).`;
  }
  const parts = [];
  if (data.message) {
    parts.push(data.message);
  }
  if (data.fieldErrors && typeof data.fieldErrors === 'object') {
    const details = Object.entries(data.fieldErrors)
      .map(([field, msg]) => `${field}: ${msg}`)
      .join(' | ');
    if (details) {
      parts.push(details);
    }
  }
  return parts.join(' — ') || `Request failed (HTTP ${fallbackStatus}).`;
}

/* 5. Reusable Authenticated API Client */
async function apiFetch(path, options = {}) {
  const { isAuthRoute = false, headers: customHeaders = {}, ...fetchOptions } = options;
  const headers = { ...customHeaders };

  if (fetchOptions.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...fetchOptions,
      headers
    });
  } catch {
    throw new Error(`Unable to reach the backend API at ${API_BASE_URL}. If hosted on Render's free tier, please wait ~50 seconds and try again.`);
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    const message = formatErrorResponse(data, response.status);

    if (response.status === 401 && !isAuthRoute) {
      clearSession();
      setAuthMode('login');
      showView('auth');
      showError('Your session has expired. Please sign in again.');
    }

    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

/* 6. View Switching & Header Helpers */
function showView(viewName) {
  dom.landingView.hidden = viewName !== 'landing';
  dom.authView.hidden = viewName !== 'auth';
  dom.appView.hidden = viewName !== 'app';
  hideError();
}

function updateUserHeader() {
  if (!state.currentUser) {
    dom.userName.textContent = '';
    dom.userRole.textContent = '';
    dom.userRole.classList.remove('admin');
    return;
  }
  dom.userName.textContent = state.currentUser.name;
  dom.userRole.textContent = state.currentUser.role;
  dom.userRole.classList.toggle('admin', state.currentUser.role === 'ADMIN');
}

function updateFilterBar() {
  dom.myIssuesBtn.setAttribute('aria-pressed', String(state.filters.myIssuesOnly));

  if (state.filters.memberId !== null) {
    dom.activeFilterLabel.textContent = `Viewing: ${state.filters.memberName}`;
    dom.activeFilterBar.hidden = false;
  } else if (state.filters.myIssuesOnly && state.currentUser) {
    dom.activeFilterLabel.textContent = `Viewing: ${state.currentUser.name} (My Assigned Issues)`;
    dom.activeFilterBar.hidden = false;
  } else {
    dom.activeFilterBar.hidden = true;
    dom.activeFilterLabel.textContent = '';
  }
}

/* 7. Auth Mode Switching (Login vs. Sign Up) */
function setAuthMode(mode) {
  state.authMode = mode;
  const isSignup = mode === 'signup';

  dom.tabLogin.setAttribute('aria-selected', String(!isSignup));
  dom.tabSignup.setAttribute('aria-selected', String(isSignup));
  dom.nameFieldGroup.hidden = !isSignup;
  dom.authName.required = isSignup;
  dom.confirmPasswordFieldGroup.hidden = !isSignup;
  dom.authConfirmPassword.required = isSignup;
  if (!isSignup) {
    dom.authConfirmPassword.value = '';
  }
  dom.authPassword.setAttribute(
    'autocomplete',
    isSignup ? 'new-password' : 'current-password'
  );
  dom.authSubmitBtn.textContent = isSignup ? 'Create Account' : 'Login';
  hideError();
}

/* 8. Session Persistence (localStorage) */
function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  state.currentUser = user;
  updateUserHeader();
}

function restoreSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  const rawUser = localStorage.getItem(USER_KEY);
  if (!token || !rawUser) return false;

  try {
    const parsedUser = JSON.parse(rawUser);
    if (parsedUser && parsedUser.email && parsedUser.name && parsedUser.role) {
      state.currentUser = parsedUser;
      updateUserHeader();
      return true;
    }
  } catch {
    clearSession();
  }
  return false;
}

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  state.currentUser = null;
  state.users = [];
  state.issues = [];
  state.allIssues = [];
  state.editingIssueId = null;
  state.filters.status = 'ALL';
  state.filters.priority = 'ALL';
  state.filters.myIssuesOnly = false;
  state.filters.memberId = null;
  state.filters.memberName = '';
  dom.filterStatus.value = 'ALL';
  dom.filterPriority.value = 'ALL';
  updateUserHeader();
  updateFilterBar();
}

/* 9. Users Directory & Assignee Dropdown */
function populateAssigneeDropdown(selectedAssigneeId = '') {
  dom.issueAssignee.replaceChildren();

  const unassigned = document.createElement('option');
  unassigned.value = '';
  unassigned.textContent = 'Unassigned';
  dom.issueAssignee.appendChild(unassigned);

  const fragment = document.createDocumentFragment();
  state.users.forEach((user) => {
    const option = document.createElement('option');
    option.value = String(user.id);
    option.textContent = `${user.name} (${user.role})`;
    fragment.appendChild(option);
  });
  dom.issueAssignee.appendChild(fragment);
  dom.issueAssignee.value = selectedAssigneeId ? String(selectedAssigneeId) : '';
}

async function loadUsers() {
  try {
    const users = await apiFetch('/users');
    state.users = Array.isArray(users) ? users : [];
    populateAssigneeDropdown(dom.issueAssignee.value);
  } catch (error) {
    if (error.status !== 401) {
      showError(error.message);
    }
  }
}

function renderMembersModal() {
  dom.membersList.replaceChildren();

  if (state.users.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-lane';
    empty.textContent = 'No registered team members found.';
    dom.membersList.appendChild(empty);
    return;
  }

  // Ensure ADMIN accounts stay pinned first even if API order changes.
  const sorted = [...state.users].sort((a, b) => {
    const rankA = a.role === 'ADMIN' ? 0 : 1;
    const rankB = b.role === 'ADMIN' ? 0 : 1;
    if (rankA !== rankB) return rankA - rankB;
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });

  const fragment = document.createDocumentFragment();

  sorted.forEach((member) => {
    const assigned = state.allIssues.filter(
      (issue) => issue.assignee && issue.assignee.id === member.id
    );
    const openCount = assigned.filter((i) => i.status === 'OPEN').length;
    const inProgressCount = assigned.filter((i) => i.status === 'IN_PROGRESS').length;
    const resolvedCount = assigned.filter((i) => i.status === 'RESOLVED').length;

    const row = document.createElement('button');
    row.type = 'button';
    row.className = member.role === 'ADMIN' ? 'member-row is-admin' : 'member-row';
    row.dataset.memberId = String(member.id);
    row.dataset.memberName = member.name;

    const top = document.createElement('div');
    top.className = 'member-row-top';

    const identity = document.createElement('div');
    identity.className = 'member-identity';

    const name = document.createElement('span');
    name.className = 'member-name';
    name.textContent = member.name;

    const email = document.createElement('span');
    email.className = 'member-email';
    email.textContent = member.email;

    identity.append(name, email);

    const roleBadge = document.createElement('span');
    roleBadge.className = member.role === 'ADMIN' ? 'role-badge admin' : 'role-badge';
    roleBadge.textContent = member.role;

    top.append(identity, roleBadge);

    const stats = document.createElement('div');
    stats.className = 'member-stats';

    const chips = [
      `${assigned.length} assigned`,
      `Open: ${openCount}`,
      `In Progress: ${inProgressCount}`,
      `Resolved: ${resolvedCount}`
    ];

    chips.forEach((label) => {
      const chip = document.createElement('span');
      chip.className = 'member-stat-chip';
      chip.textContent = label;
      stats.appendChild(chip);
    });

    row.append(top, stats);
    fragment.appendChild(row);
  });

  dom.membersList.appendChild(fragment);
}

/* 10. Counters & Board Rendering */
function getVisibleIssues() {
  let list = state.issues;

  if (state.filters.memberId !== null) {
    list = list.filter(
      (issue) => issue.assignee && issue.assignee.id === state.filters.memberId
    );
  } else if (state.filters.myIssuesOnly && state.currentUser) {
    list = list.filter(
      (issue) => issue.assignee && issue.assignee.id === state.currentUser.id
    );
  }

  return list;
}

function updateGlobalCounters() {
  const source = state.allIssues;
  dom.countTotal.textContent = String(source.length);
  dom.countOpen.textContent = String(source.filter((i) => i.status === 'OPEN').length);
  dom.countInProgress.textContent = String(source.filter((i) => i.status === 'IN_PROGRESS').length);
  dom.countResolved.textContent = String(source.filter((i) => i.status === 'RESOLVED').length);
}

function createActionButton(label, action, issueId, targetStatus) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'issue-action-btn';
  btn.textContent = label;
  btn.dataset.action = action;
  btn.dataset.issueId = String(issueId);
  if (targetStatus) {
    btn.dataset.targetStatus = targetStatus;
  }
  return btn;
}

function createIssueCard(issue) {
  const card = document.createElement('article');
  card.className = 'issue-card';
  card.dataset.issueId = String(issue.id);

  const metaRow = document.createElement('div');
  metaRow.className = 'issue-meta';

  const badge = document.createElement('span');
  badge.className = `priority-badge ${issue.priority.toLowerCase()}`;
  badge.textContent = issue.priority;

  const idLabel = document.createElement('span');
  idLabel.className = 'issue-id';
  idLabel.textContent = `#${issue.id}`;

  metaRow.append(badge, idLabel);

  const title = document.createElement('h3');
  title.textContent = issue.title;

  const description = document.createElement('p');
  description.textContent = issue.description || 'No description provided.';

  const people = document.createElement('div');
  people.className = 'issue-meta';

  const creatorName = issue.createdBy ? issue.createdBy.name : 'Unknown';
  const creator = document.createElement('span');
  creator.textContent = `By ${creatorName}`;

  const assignee = document.createElement('span');
  assignee.textContent = issue.assignee
    ? `Assigned: ${issue.assignee.name}`
    : 'Unassigned';

  people.append(creator, assignee);

  const actions = document.createElement('div');
  actions.className = 'issue-actions';

  if (issue.status === 'OPEN') {
    actions.appendChild(createActionButton('Start →', 'move', issue.id, 'IN_PROGRESS'));
  } else if (issue.status === 'IN_PROGRESS') {
    actions.appendChild(createActionButton('← Back', 'move', issue.id, 'OPEN'));
    actions.appendChild(createActionButton('Resolve ✓', 'move', issue.id, 'RESOLVED'));
  } else if (issue.status === 'RESOLVED') {
    actions.appendChild(createActionButton('↺ Reopen', 'move', issue.id, 'OPEN'));
  }

  actions.appendChild(createActionButton('Edit', 'edit', issue.id));
  actions.appendChild(createActionButton('Delete', 'delete', issue.id));

  card.append(metaRow, title, description, people, actions);
  return card;
}

function renderBoard() {
  const lanes = ['OPEN', 'IN_PROGRESS', 'RESOLVED'];

  lanes.forEach((status) => {
    dom.laneLists[status].replaceChildren();
  });

  const visibleIssues = getVisibleIssues();
  const visibleCounts = { OPEN: 0, IN_PROGRESS: 0, RESOLVED: 0 };

  visibleIssues.forEach((issue) => {
    const laneList = dom.laneLists[issue.status];
    if (!laneList) return;
    laneList.appendChild(createIssueCard(issue));
    visibleCounts[issue.status] += 1;
  });

  lanes.forEach((status) => {
    dom.laneCounts[status].textContent = String(visibleCounts[status]);
    if (visibleCounts[status] === 0 && !state.isLoading) {
      const empty = document.createElement('p');
      empty.className = 'empty-lane';
      empty.textContent = 'No issues in this lane.';
      dom.laneLists[status].appendChild(empty);
    }
  });

  updateGlobalCounters();
  updateFilterBar();
}

/* 11. Create / Edit Issue Modal Helpers */
function openCreateModal() {
  state.editingIssueId = null;
  dom.issueModalHeading.textContent = 'Create Issue';
  dom.createIssueSubmitBtn.textContent = 'Create Issue';
  dom.issueForm.reset();
  dom.issuePriority.value = 'MEDIUM';
  populateAssigneeDropdown('');
  hideError();
  dom.issueModal.showModal();
  dom.issueTitle.focus();
}

function openEditModal(issue) {
  state.editingIssueId = issue.id;
  dom.issueModalHeading.textContent = `Edit Issue #${issue.id}`;
  dom.createIssueSubmitBtn.textContent = 'Save Changes';
  dom.issueTitle.value = issue.title;
  dom.issueDescription.value = issue.description || '';
  dom.issuePriority.value = issue.priority;
  populateAssigneeDropdown(issue.assignee ? issue.assignee.id : '');
  hideError();
  dom.issueModal.showModal();
  dom.issueTitle.focus();
}

/* 12. Live Backend Issue Operations */
async function loadIssues() {
  const params = new URLSearchParams();
  if (state.filters.status !== 'ALL') {
    params.set('status', state.filters.status);
  }
  if (state.filters.priority !== 'ALL') {
    params.set('priority', state.filters.priority);
  }
  const hasFilters = params.toString().length > 0;
  const queryPath = hasFilters ? `/issues?${params.toString()}` : '/issues';

  setLoading(true, 'Loading sprint issues… (first request may take ~50s if Render is waking up)');
  try {
    if (hasFilters) {
      const [filtered, all] = await Promise.all([
        apiFetch(queryPath),
        apiFetch('/issues')
      ]);
      state.issues = Array.isArray(filtered) ? filtered : [];
      state.allIssues = Array.isArray(all) ? all : [];
    } else {
      const all = await apiFetch('/issues');
      state.issues = Array.isArray(all) ? all : [];
      state.allIssues = state.issues;
    }
  } catch (error) {
    if (error.status !== 401) {
      showError(error.message);
    }
  } finally {
    setLoading(false);
    renderBoard();
  }
}

/* 13. Event Listeners */
function bindEvents() {
  dom.errorDismissBtn.addEventListener('click', hideError);

  dom.landingLoginBtn.addEventListener('click', () => {
    setAuthMode('login');
    showView('auth');
  });

  dom.landingSignupBtn.addEventListener('click', () => {
    setAuthMode('signup');
    showView('auth');
  });

  dom.backToLandingBtn.addEventListener('click', () => showView('landing'));
  dom.tabLogin.addEventListener('click', () => setAuthMode('login'));
  dom.tabSignup.addEventListener('click', () => setAuthMode('signup'));

  // Auth form submission (with Confirm Password check on Sign Up)
  dom.authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    hideError();

    const name = dom.authName.value.trim();
    const email = dom.authEmail.value.trim();
    const password = dom.authPassword.value;
    const confirmPassword = dom.authConfirmPassword.value;
    const isSignup = state.authMode === 'signup';

    if (isSignup && !name) {
      showError('Please enter your name to create an account.');
      dom.authName.focus();
      return;
    }

    if (!email || !password) {
      showError('Please enter both your email and password.');
      return;
    }

    if (isSignup && password !== confirmPassword) {
      showError('Passwords do not match. Please re-enter your confirmation password.');
      dom.authConfirmPassword.focus();
      return;
    }

    const endpoint = isSignup ? '/auth/register' : '/auth/login';
    const payload = isSignup ? { name, email, password } : { email, password };

    dom.authSubmitBtn.disabled = true;
    dom.authSubmitBtn.textContent = isSignup ? 'Creating account…' : 'Signing in…';
    setAuthLoading(true, 'Connecting to server… the first request may take ~50 seconds while Render’s free tier wakes up.');

    try {
      const data = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
        isAuthRoute: true
      });
      saveSession(data.token, data.user);
      dom.authForm.reset();
      showView('app');
      await Promise.all([loadUsers(), loadIssues()]);
    } catch (error) {
      showError(error.message);
    } finally {
      dom.authSubmitBtn.disabled = false;
      dom.authSubmitBtn.textContent = state.authMode === 'signup' ? 'Create Account' : 'Login';
      setAuthLoading(false);
    }
  });

  // Dashboard filters
  dom.filterStatus.addEventListener('change', async (event) => {
    state.filters.status = event.target.value;
    hideError();
    await loadIssues();
  });

  dom.filterPriority.addEventListener('change', async (event) => {
    state.filters.priority = event.target.value;
    hideError();
    await loadIssues();
  });

  // "My Assigned Issues" toggle button
  dom.myIssuesBtn.addEventListener('click', () => {
    state.filters.myIssuesOnly = !state.filters.myIssuesOnly;
    if (state.filters.myIssuesOnly) {
      state.filters.memberId = null;
      state.filters.memberName = '';
    }
    renderBoard();
  });

  // Clear active member / my-issues pill
  dom.clearMemberFilterBtn.addEventListener('click', () => {
    state.filters.memberId = null;
    state.filters.memberName = '';
    state.filters.myIssuesOnly = false;
    renderBoard();
  });

  // Members directory panel
  dom.membersBtn.addEventListener('click', async () => {
    hideError();
    await loadUsers();
    renderMembersModal();
    dom.membersModal.showModal();
  });

  dom.closeMembersBtn.addEventListener('click', () => {
    dom.membersModal.close();
  });

  dom.membersList.addEventListener('click', (event) => {
    const row = event.target.closest('button[data-member-id]');
    if (!row) return;

    state.filters.memberId = Number(row.dataset.memberId);
    state.filters.memberName = row.dataset.memberName;
    state.filters.myIssuesOnly = false;
    dom.membersModal.close();
    renderBoard();
  });

  // Create / Edit Issue modal controls
  dom.newIssueBtn.addEventListener('click', openCreateModal);

  dom.cancelIssueBtn.addEventListener('click', () => {
    state.editingIssueId = null;
    dom.issueModal.close();
    dom.issueForm.reset();
  });

  dom.logoutBtn.addEventListener('click', () => {
    clearSession();
    setAuthMode('login');
    showView('auth');
  });

  // Create or Edit Issue form submission
  dom.issueForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    hideError();

    const title = dom.issueTitle.value.trim();
    const description = dom.issueDescription.value.trim();
    const priority = dom.issuePriority.value;
    const rawAssigneeId = dom.issueAssignee.value;
    const assigneeId = rawAssigneeId ? Number(rawAssigneeId) : null;

    if (!title) {
      showError('Issue title is required.');
      dom.issueTitle.focus();
      return;
    }

    const isEditing = state.editingIssueId !== null;
    dom.createIssueSubmitBtn.disabled = true;
    dom.createIssueSubmitBtn.textContent = isEditing ? 'Saving…' : 'Creating…';

    try {
      await apiFetch(isEditing ? `/issues/${state.editingIssueId}` : '/issues', {
        method: isEditing ? 'PUT' : 'POST',
        body: JSON.stringify({ title, description, priority, assigneeId })
      });
      state.editingIssueId = null;
      dom.issueModal.close();
      dom.issueForm.reset();
      await loadIssues();
    } catch (error) {
      if (error.status !== 401) {
        showError(error.message);
      }
    } finally {
      dom.createIssueSubmitBtn.disabled = false;
      dom.createIssueSubmitBtn.textContent = state.editingIssueId !== null ? 'Save Changes' : 'Create Issue';
    }
  });

  // Event delegation on Kanban board
  dom.kanbanBoard.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    hideError();

    const action = button.dataset.action;
    const issueId = Number(button.dataset.issueId);
    if (!Number.isFinite(issueId)) return;

    if (action === 'edit') {
      const issue = state.allIssues.find((i) => i.id === issueId)
        || state.issues.find((i) => i.id === issueId);
      if (issue) {
        openEditModal(issue);
      }
      return;
    }

    button.disabled = true;

    try {
      if (action === 'move') {
        const nextStatus = button.dataset.targetStatus;
        if (nextStatus === 'OPEN' || nextStatus === 'IN_PROGRESS' || nextStatus === 'RESOLVED') {
          await apiFetch(`/issues/${issueId}`, {
            method: 'PUT',
            body: JSON.stringify({ status: nextStatus })
          });
          await loadIssues();
        }
        return;
      }

      if (action === 'delete') {
        await apiFetch(`/issues/${issueId}`, {
          method: 'DELETE'
        });
        await loadIssues();
      }
    } catch (error) {
      if (error.status !== 401) {
        showError(error.message);
      }
      button.disabled = false;
    }
  });
}

/* 14. Application Bootstrap */
async function init() {
  bindEvents();

  if (restoreSession()) {
    showView('app');
    await Promise.all([loadUsers(), loadIssues()]);
  } else {
    setAuthMode('login');
    showView('landing');
  }
}

init();
