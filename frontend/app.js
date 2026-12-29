/* ==========================================================================
   SprintPulse — Interactive SPA Logic with Mock Data (Unit 3)
   Pure Vanilla ES6+ JavaScript. Zero frameworks, zero libraries.
   Unit 3 runs strictly in memory + localStorage; Unit 4+ swaps in Spring Boot.
   ========================================================================== */

'use strict';

/* 1. Constants & Auth Storage Keys
   Centralizing keys prevents silent typos across login, restore, and logout. */
const TOKEN_KEY = 'sprintpulse_token';
const USER_KEY = 'sprintpulse_user';

const TEAM_MEMBERS = [
  'Thilak Jayaraj',
  'Maya Lin',
  'Arjun Rao',
  'Elena Vasquez'
];

/* 2. In-Memory Mock State
   Holding a single state object keeps UI rendering deterministic:
   every user action mutates state, then calls renderBoard(). */
const state = {
  currentUser: null,
  authMode: 'login', // 'login' | 'signup'
  filters: {
    status: 'ALL',
    priority: 'ALL'
  },
  nextIssueId: 106,
  issues: [
    {
      id: 101,
      title: 'Wire stateless JWT filter in Spring Security',
      description: 'Validate Authorization Bearer header and populate SecurityContext on protected routes.',
      status: 'OPEN',
      priority: 'HIGH',
      createdBy: 'Maya Lin',
      assignee: 'Thilak Jayaraj'
    },
    {
      id: 102,
      title: 'Add Jakarta Validation to CreateIssueRequest',
      description: 'Reject blank titles and unsupported priority values with clean 400 JSON errors.',
      status: 'OPEN',
      priority: 'MEDIUM',
      createdBy: 'Arjun Rao',
      assignee: ''
    },
    {
      id: 103,
      title: 'Design PostgreSQL schema with foreign keys',
      description: 'Link issues.created_by and issues.assignee_id to users.id with enum status/priority columns.',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      createdBy: 'Elena Vasquez',
      assignee: 'Maya Lin'
    },
    {
      id: 104,
      title: 'Add keyboard focus outlines for Kanban controls',
      description: 'Ensure every filter dropdown, tab toggle, and modal button shows a visible lime focus ring.',
      status: 'IN_PROGRESS',
      priority: 'LOW',
      createdBy: 'Thilak Jayaraj',
      assignee: 'Thilak Jayaraj'
    },
    {
      id: 105,
      title: 'Set up semantic HTML5 shell and dark mode tokens',
      description: 'Separate structure, styles, and logic cleanly with zero inline CSS or JavaScript.',
      status: 'RESOLVED',
      priority: 'MEDIUM',
      createdBy: 'Maya Lin',
      assignee: 'Elena Vasquez'
    }
  ]
};

/* 3. Cached DOM References
   Querying once at startup avoids repeated DOM lookups on every render. */
const dom = {
  // Error Banner
  errorBanner: document.getElementById('error-banner'),
  errorMessage: document.getElementById('error-message'),
  errorDismissBtn: document.getElementById('error-dismiss-btn'),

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
  authSubmitBtn: document.getElementById('auth-submit-btn'),

  // Dashboard Counters & Controls
  countTotal: document.getElementById('count-total'),
  countOpen: document.getElementById('count-open'),
  countInProgress: document.getElementById('count-in-progress'),
  countResolved: document.getElementById('count-resolved'),
  filterStatus: document.getElementById('filter-status'),
  filterPriority: document.getElementById('filter-priority'),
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

  // Create Issue Dialog
  issueModal: document.getElementById('issue-modal'),
  issueForm: document.getElementById('issue-form'),
  issueTitle: document.getElementById('issue-title'),
  issueDescription: document.getElementById('issue-description'),
  issuePriority: document.getElementById('issue-priority'),
  issueAssignee: document.getElementById('issue-assignee'),
  cancelIssueBtn: document.getElementById('cancel-issue-btn')
};

/* 4. Global Error Banner Helpers */
function showError(message) {
  // textContent avoids interpreting error text as HTML (prevents XSS).
  dom.errorMessage.textContent = message;
  dom.errorBanner.hidden = false;
}

function hideError() {
  dom.errorMessage.textContent = '';
  dom.errorBanner.hidden = true;
}

/* 5. View Switching (Strict SPA — toggles native hidden attribute, no redirects) */
function showView(viewName) {
  dom.landingView.hidden = viewName !== 'landing';
  dom.authView.hidden = viewName !== 'auth';
  dom.appView.hidden = viewName !== 'app';
  hideError();
}

/* 6. Auth Mode Switching (Login vs. Sign Up) */
function setAuthMode(mode) {
  state.authMode = mode;
  const isSignup = mode === 'signup';

  dom.tabLogin.setAttribute('aria-selected', String(!isSignup));
  dom.tabSignup.setAttribute('aria-selected', String(isSignup));
  dom.nameFieldGroup.hidden = !isSignup;
  dom.authName.required = isSignup;
  dom.authPassword.setAttribute(
    'autocomplete',
    isSignup ? 'new-password' : 'current-password'
  );
  dom.authSubmitBtn.textContent = isSignup ? 'Create Account' : 'Login';
  hideError();
}

/* 7. Populate Assignee Dropdown inside Create Issue Modal */
function populateAssigneeOptions() {
  // Preserve the default "Unassigned (optional)" option from index.html.
  const fragment = document.createDocumentFragment();
  TEAM_MEMBERS.forEach((member) => {
    const option = document.createElement('option');
    option.value = member;
    option.textContent = member;
    fragment.appendChild(option);
  });
  dom.issueAssignee.appendChild(fragment);
}

/* 8. Issue Filtering & Counters */
function getFilteredIssues() {
  return state.issues.filter((issue) => {
    const matchesStatus =
      state.filters.status === 'ALL' || issue.status === state.filters.status;
    const matchesPriority =
      state.filters.priority === 'ALL' || issue.priority === state.filters.priority;
    return matchesStatus && matchesPriority;
  });
}

function updateGlobalCounters() {
  // Global counters reflect ALL sprint issues so users always see true sprint totals.
  const total = state.issues.length;
  const openCount = state.issues.filter((i) => i.status === 'OPEN').length;
  const inProgressCount = state.issues.filter((i) => i.status === 'IN_PROGRESS').length;
  const resolvedCount = state.issues.filter((i) => i.status === 'RESOLVED').length;

  dom.countTotal.textContent = String(total);
  dom.countOpen.textContent = String(openCount);
  dom.countInProgress.textContent = String(inProgressCount);
  dom.countResolved.textContent = String(resolvedCount);
}

/* 9. Safe Issue Card Builder
   Every dynamic field is assigned via textContent (never raw innerHTML),
   protecting the board against script injection from user-supplied text. */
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

  // Meta row: priority badge + issue ID
  const metaRow = document.createElement('div');
  metaRow.className = 'issue-meta';

  const badge = document.createElement('span');
  badge.className = `priority-badge ${issue.priority.toLowerCase()}`;
  badge.textContent = issue.priority;

  const idLabel = document.createElement('span');
  idLabel.className = 'issue-id';
  idLabel.textContent = `#${issue.id}`;

  metaRow.append(badge, idLabel);

  // Title & description
  const title = document.createElement('h3');
  title.textContent = issue.title;

  const description = document.createElement('p');
  description.textContent = issue.description || 'No description provided.';

  // Creator / Assignee metadata
  const people = document.createElement('div');
  people.className = 'issue-meta';

  const creator = document.createElement('span');
  creator.textContent = `By ${issue.createdBy}`;

  const assignee = document.createElement('span');
  assignee.textContent = issue.assignee
    ? `Assigned: ${issue.assignee}`
    : 'Unassigned';

  people.append(creator, assignee);

  // Contextual workflow & RBAC delete buttons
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

  actions.appendChild(createActionButton('Delete', 'delete', issue.id));

  card.append(metaRow, title, description, people, actions);
  return card;
}

/* 10. Render Kanban Board */
function renderBoard() {
  const lanes = ['OPEN', 'IN_PROGRESS', 'RESOLVED'];
  const filtered = getFilteredIssues();

  // Clear existing cards cleanly before re-rendering current state.
  lanes.forEach((status) => {
    dom.laneLists[status].replaceChildren();
  });

  const visibleCounts = { OPEN: 0, IN_PROGRESS: 0, RESOLVED: 0 };

  filtered.forEach((issue) => {
    const laneList = dom.laneLists[issue.status];
    if (!laneList) return;
    laneList.appendChild(createIssueCard(issue));
    visibleCounts[issue.status] += 1;
  });

  // Update each column header badge to match the cards currently shown in that lane.
  lanes.forEach((status) => {
    dom.laneCounts[status].textContent = String(visibleCounts[status]);
  });

  updateGlobalCounters();
}

/* 11. Auth & Session Persistence (localStorage) */
function saveSession(user) {
  const mockToken = `mock-jwt-${Date.now()}`;
  localStorage.setItem(TOKEN_KEY, mockToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  state.currentUser = user;
}

function restoreSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  const rawUser = localStorage.getItem(USER_KEY);
  if (!token || !rawUser) return false;

  try {
    const parsedUser = JSON.parse(rawUser);
    if (parsedUser && parsedUser.email && parsedUser.name) {
      state.currentUser = parsedUser;
      return true;
    }
  } catch {
    // Corrupted JSON in localStorage: clear safely instead of crashing startup.
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
  return false;
}

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  state.currentUser = null;
}

/* 12. Event Listeners */
function bindEvents() {
  // Error banner dismiss
  dom.errorDismissBtn.addEventListener('click', hideError);

  // Landing view buttons
  dom.landingLoginBtn.addEventListener('click', () => {
    setAuthMode('login');
    showView('auth');
  });

  dom.landingSignupBtn.addEventListener('click', () => {
    setAuthMode('signup');
    showView('auth');
  });

  // Auth view navigation & mode tabs
  dom.backToLandingBtn.addEventListener('click', () => showView('landing'));
  dom.tabLogin.addEventListener('click', () => setAuthMode('login'));
  dom.tabSignup.addEventListener('click', () => setAuthMode('signup'));

  // Auth form submission (mock JWT login / signup)
  dom.authForm.addEventListener('submit', (event) => {
    event.preventDefault();
    hideError();

    const name = dom.authName.value.trim();
    const email = dom.authEmail.value.trim();
    const password = dom.authPassword.value;

    if (state.authMode === 'signup' && !name) {
      showError('Please enter your name to create an account.');
      dom.authName.focus();
      return;
    }

    if (!email || !password) {
      showError('Please enter both your email and password.');
      return;
    }

    // Derive a friendly display name in Login mode from the email prefix.
    const fallbackName = email.split('@')[0] || 'SprintPulse User';
    const user = {
      id: Date.now(),
      name: state.authMode === 'signup' ? name : fallbackName,
      email,
      role: 'USER'
    };

    saveSession(user);
    dom.authForm.reset();
    showView('app');
    renderBoard();
  });

  // Dashboard filters (in-place re-render, zero page reload)
  dom.filterStatus.addEventListener('change', (event) => {
    state.filters.status = event.target.value;
    renderBoard();
  });

  dom.filterPriority.addEventListener('change', (event) => {
    state.filters.priority = event.target.value;
    renderBoard();
  });

  // Open Create Issue modal using native <dialog>.showModal()
  dom.newIssueBtn.addEventListener('click', () => {
    hideError();
    dom.issueModal.showModal();
    dom.issueTitle.focus();
  });

  // Cancel modal button closes overlay and clears unsaved input
  dom.cancelIssueBtn.addEventListener('click', () => {
    dom.issueModal.close();
    dom.issueForm.reset();
  });

  // Sign out: clear localStorage, reset filters, return to landing view
  dom.logoutBtn.addEventListener('click', () => {
    clearSession();
    state.filters.status = 'ALL';
    state.filters.priority = 'ALL';
    dom.filterStatus.value = 'ALL';
    dom.filterPriority.value = 'ALL';
    showView('landing');
  });

  // Create Issue form submission
  dom.issueForm.addEventListener('submit', (event) => {
    event.preventDefault();
    hideError();

    const title = dom.issueTitle.value.trim();
    const description = dom.issueDescription.value.trim();
    const priority = dom.issuePriority.value;
    const assignee = dom.issueAssignee.value;

    if (!title) {
      showError('Issue title is required.');
      dom.issueTitle.focus();
      return;
    }

    const newIssue = {
      id: state.nextIssueId++,
      title,
      description,
      status: 'OPEN',
      priority,
      createdBy: state.currentUser ? state.currentUser.name : 'Unknown',
      assignee
    };

    state.issues.unshift(newIssue);
    dom.issueModal.close();
    dom.issueForm.reset();
    renderBoard();
  });

  /* Event Delegation on .kanban-board
     Instead of attaching separate click listeners to every button inside every
     card, a single listener on the parent board inspects event.target.closest().
     This scales cleanly when cards are dynamically re-rendered. */
  dom.kanbanBoard.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    hideError();

    const action = button.dataset.action;
    const issueId = Number(button.dataset.issueId);
    const issueIndex = state.issues.findIndex((item) => item.id === issueId);
    if (issueIndex === -1) return;

    const issue = state.issues[issueIndex];

    if (action === 'move') {
      const nextStatus = button.dataset.targetStatus;
      if (nextStatus === 'OPEN' || nextStatus === 'IN_PROGRESS' || nextStatus === 'RESOLVED') {
        issue.status = nextStatus;
        renderBoard();
      }
      return;
    }

    if (action === 'delete') {
      // Client-side mock RBAC mirrors Unit 4+ backend enforcement in IssueService.
      const isAdmin = state.currentUser && state.currentUser.role === 'ADMIN';
      const isCreator = state.currentUser && issue.createdBy === state.currentUser.name;

      if (!isAdmin && !isCreator) {
        showError('Only an ADMIN or the issue creator can delete this issue.');
        return;
      }

      state.issues.splice(issueIndex, 1);
      renderBoard();
    }
  });
}

/* 13. Application Bootstrap */
function init() {
  populateAssigneeOptions();
  bindEvents();

  if (restoreSession()) {
    showView('app');
    renderBoard();
  } else {
    setAuthMode('login');
    showView('landing');
  }
}

init();
