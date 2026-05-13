const STORAGE_KEY = "teamPlannerState";

const defaultState = {
  people: ["Alex", "Sam", "Mina"],
  events: [
    {
      id: crypto.randomUUID(),
      title: "Wochenplanung",
      date: new Date().toISOString().slice(0, 10),
      time: "09:30",
      duration: "30 Min.",
      people: ["Alex", "Sam", "Mina"],
      notes: "Prioritäten und Zuständigkeiten abstimmen",
    },
  ],
  todos: [
    {
      id: crypto.randomUUID(),
      title: "Agenda vorbereiten",
      dueDate: new Date().toISOString().slice(0, 10),
      assignee: "Alex",
      priority: "Hoch",
      done: false,
    },
  ],
  filter: "all",
};

let state = loadState();

const personForm = document.querySelector("#person-form");
const eventForm = document.querySelector("#event-form");
const todoForm = document.querySelector("#todo-form");
const personFilter = document.querySelector("#person-filter");
const peopleList = document.querySelector("#people-list");
const peopleCount = document.querySelector("#people-count");
const eventsList = document.querySelector("#events-list");
const todosList = document.querySelector("#todos-list");
const eventsCount = document.querySelector("#events-count");
const todosCount = document.querySelector("#todos-count");
const statOpenTodos = document.querySelector("#stat-open-todos");
const statUpcomingEvents = document.querySelector("#stat-upcoming-events");
const emptyStateTemplate = document.querySelector("#empty-state-template");

function loadState() {
  const savedState = localStorage.getItem(STORAGE_KEY);

  if (!savedState) {
    return defaultState;
  }

  try {
    const parsedState = JSON.parse(savedState);
    return {
      ...defaultState,
      ...parsedState,
      people: parsedState.people?.length ? parsedState.people : defaultState.people,
      events: parsedState.events ?? [],
      todos: parsedState.todos ?? [],
    };
  } catch {
    return defaultState;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function render() {
  renderPeople();
  renderSelectors();
  renderEvents();
  renderTodos();
  renderStats();
  saveState();
}

function renderPeople() {
  peopleList.innerHTML = "";
  peopleCount.textContent = `${state.people.length} ${state.people.length === 1 ? "Person" : "Personen"}`;

  state.people.forEach((person) => {
    const chip = document.createElement("span");
    chip.className = "person-chip";
    chip.innerHTML = `<span>${escapeHtml(person)}</span>`;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.title = `${person} entfernen`;
    removeButton.textContent = "×";
    removeButton.addEventListener("click", () => removePerson(person));
    chip.append(removeButton);
    peopleList.append(chip);
  });
}

function renderSelectors() {
  const eventPeopleSelect = eventForm.elements.people;
  const todoAssigneeSelect = todoForm.elements.assignee;

  personFilter.innerHTML = `<option value="all">Alle Personen</option>`;
  eventPeopleSelect.innerHTML = "";
  todoAssigneeSelect.innerHTML = "";

  state.people.forEach((person) => {
    personFilter.add(new Option(person, person, false, state.filter === person));
    eventPeopleSelect.add(new Option(person, person));
    todoAssigneeSelect.add(new Option(person, person));
  });

  personFilter.value = state.filter;
}

function renderEvents() {
  const filteredEvents = state.events
    .filter((event) => state.filter === "all" || event.people.includes(state.filter))
    .sort((first, second) => `${first.date}T${first.time}`.localeCompare(`${second.date}T${second.time}`));

  eventsList.innerHTML = "";
  eventsCount.textContent = filteredEvents.length;

  if (!filteredEvents.length) {
    eventsList.append(emptyStateTemplate.content.cloneNode(true));
    return;
  }

  filteredEvents.forEach((event) => {
    const card = document.createElement("article");
    card.className = "item-card";
    card.innerHTML = `
      <div class="item-card__top">
        <h3>${escapeHtml(event.title)}</h3>
        <button class="ghost" type="button" data-action="delete-event" data-id="${event.id}">Löschen</button>
      </div>
      <div class="people-list">${event.people.map((person) => `<span class="person-tag">${escapeHtml(person)}</span>`).join("")}</div>
      <p class="item-meta">
        <span>${formatDate(event.date)}</span>
        <span>${event.time} Uhr</span>
        ${event.duration ? `<span>${escapeHtml(event.duration)}</span>` : ""}
      </p>
      ${event.notes ? `<p>${escapeHtml(event.notes)}</p>` : ""}
    `;
    eventsList.append(card);
  });
}

function renderTodos() {
  const filteredTodos = state.todos
    .filter((todo) => state.filter === "all" || todo.assignee === state.filter)
    .sort((first, second) => first.done - second.done || first.dueDate.localeCompare(second.dueDate));

  todosList.innerHTML = "";
  todosCount.textContent = filteredTodos.length;

  if (!filteredTodos.length) {
    todosList.append(emptyStateTemplate.content.cloneNode(true));
    return;
  }

  filteredTodos.forEach((todo) => {
    const card = document.createElement("article");
    card.className = `item-card ${todo.done ? "todo-complete" : ""}`;
    card.innerHTML = `
      <div class="item-card__top">
        <label class="todo-check">
          <input type="checkbox" data-action="toggle-todo" data-id="${todo.id}" ${todo.done ? "checked" : ""} />
          <span>${escapeHtml(todo.title)}</span>
        </label>
        <button class="ghost" type="button" data-action="delete-todo" data-id="${todo.id}">Löschen</button>
      </div>
      <p class="item-meta">
        <span>${formatDate(todo.dueDate)}</span>
        <span>${escapeHtml(todo.assignee)}</span>
        <span class="priority priority--${todo.priority.toLowerCase()}">${todo.priority}</span>
      </p>
    `;
    todosList.append(card);
  });
}

function renderStats() {
  const today = new Date().toISOString().slice(0, 10);
  statOpenTodos.textContent = state.todos.filter((todo) => !todo.done).length;
  statUpcomingEvents.textContent = state.events.filter((event) => event.date >= today).length;
}

function removePerson(person) {
  if (state.people.length === 1) {
    alert("Mindestens eine Person muss vorhanden sein.");
    return;
  }

  state.people = state.people.filter((name) => name !== person);
  state.events = state.events
    .map((event) => ({ ...event, people: event.people.filter((name) => name !== person) }))
    .filter((event) => event.people.length);
  state.todos = state.todos.filter((todo) => todo.assignee !== person);
  state.filter = state.filter === person ? "all" : state.filter;
  render();
}

personForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const personName = new FormData(personForm).get("personName").trim();

  if (!personName || state.people.some((person) => person.toLowerCase() === personName.toLowerCase())) {
    personForm.reset();
    return;
  }

  state.people.push(personName);
  personForm.reset();
  render();
});

eventForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(eventForm);
  const selectedPeople = Array.from(eventForm.elements.people.selectedOptions).map((option) => option.value);

  state.events.push({
    id: crypto.randomUUID(),
    title: formData.get("title").trim(),
    date: formData.get("date"),
    time: formData.get("time"),
    duration: formData.get("duration").trim(),
    people: selectedPeople,
    notes: formData.get("notes").trim(),
  });

  eventForm.reset();
  render();
});

todoForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(todoForm);

  state.todos.push({
    id: crypto.randomUUID(),
    title: formData.get("title").trim(),
    dueDate: formData.get("dueDate"),
    assignee: formData.get("assignee"),
    priority: formData.get("priority"),
    done: false,
  });

  todoForm.reset();
  render();
});

personFilter.addEventListener("change", (event) => {
  state.filter = event.target.value;
  render();
});

eventsList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action='delete-event']");

  if (!button) {
    return;
  }

  state.events = state.events.filter((item) => item.id !== button.dataset.id);
  render();
});

todosList.addEventListener("click", (event) => {
  const deleteButton = event.target.closest("[data-action='delete-todo']");
  const toggleCheckbox = event.target.closest("[data-action='toggle-todo']");

  if (deleteButton) {
    state.todos = state.todos.filter((item) => item.id !== deleteButton.dataset.id);
    render();
    return;
  }

  if (toggleCheckbox) {
    state.todos = state.todos.map((todo) =>
      todo.id === toggleCheckbox.dataset.id ? { ...todo, done: toggleCheckbox.checked } : todo,
    );
    render();
  }
});

function formatDate(date) {
  return new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" }).format(new Date(`${date}T00:00:00`));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

render();
