document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const searchInput = document.getElementById("search");
  const categoryFilter = document.getElementById("category-filter");
  const sortSelect = document.getElementById("sort");
  const categoriesList = document.getElementById("categories-list");
  const activityCount = document.getElementById("activity-count");

  let allActivities = {};
  let currentCategory = "";
  let currentSearch = "";
  let currentSort = "name";

  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      allActivities = await response.json();

      renderFilters();
      renderActivities(getFilteredActivities());
      populateActivityOptions();
    } catch (error) {
      activitiesList.innerHTML =
        "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  function getFilteredActivities() {
    return Object.entries(allActivities)
      .map(([name, details]) => ({ name, ...details }))
      .filter((activity) => {
        const matchesCategory =
          !currentCategory || activity.category === currentCategory;
        const query = currentSearch.trim().toLowerCase();
        const matchesSearch =
          !query ||
          activity.name.toLowerCase().includes(query) ||
          activity.description.toLowerCase().includes(query);
        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        if (currentSort === "schedule") {
          return a.schedule.localeCompare(b.schedule);
        }
        if (currentSort === "availability") {
          const aOpen = a.max_participants - a.participants.length;
          const bOpen = b.max_participants - b.participants.length;
          return bOpen - aOpen;
        }
        return a.name.localeCompare(b.name);
      });
  }

  function renderFilters() {
    const categorySet = new Set(
      Object.values(allActivities).map((activity) => activity.category)
    );
    categoryFilter.innerHTML = `<option value="">All categories</option>`;
    categoriesList.innerHTML = "";

    categorySet.forEach((category) => {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      categoryFilter.appendChild(option);

      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "category-chip";
      chip.textContent = category;
      chip.addEventListener("click", () => {
        currentCategory = category;
        categoryFilter.value = category;
        updateActivityView();
      });
      categoriesList.appendChild(chip);
    });

    const clearChip = document.createElement("button");
    clearChip.type = "button";
    clearChip.className = "category-chip clear-chip";
    clearChip.textContent = "Show all";
    clearChip.addEventListener("click", () => {
      currentCategory = "";
      categoryFilter.value = "";
      updateActivityView();
    });
    categoriesList.prepend(clearChip);
  }

  function populateActivityOptions() {
    activitySelect.innerHTML =
      "<option value=\"\">-- Select an activity --</option>";
    Object.keys(allActivities).forEach((name) => {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      activitySelect.appendChild(option);
    });
  }

  function renderActivities(filteredActivities) {
    activitiesList.innerHTML = "";
    activityCount.textContent = `${filteredActivities.length} activities found`;

    if (filteredActivities.length === 0) {
      activitiesList.innerHTML =
        "<p>No activities match this search. Try a different filter.</p>";
      return;
    }

    filteredActivities.forEach((activity) => {
      const activityCard = document.createElement("div");
      activityCard.className = "activity-card";

      const spotsLeft = activity.max_participants - activity.participants.length;
      const participantsHTML =
        activity.participants.length > 0
          ? `<div class="participants-section">
              <h5>Participants:</h5>
              <ul class="participants-list">
                ${activity.participants
                  .map(
                    (email) =>
                      `<li><span class="participant-email">${email}</span><button class="delete-btn" data-activity="${activity.name}" data-email="${email}">❌</button></li>`
                  )
                  .join("")}
              </ul>
            </div>`
          : `<p><em>No participants yet</em></p>`;

      activityCard.innerHTML = `
        <h4>${activity.name}</h4>
        <p class="activity-category">${activity.category}</p>
        <p>${activity.description}</p>
        <p><strong>Schedule:</strong> ${activity.schedule}</p>
        <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
        <div class="participants-container">
          ${participantsHTML}
        </div>
      `;

      activitiesList.appendChild(activityCard);
    });

    document.querySelectorAll(".delete-btn").forEach((button) => {
      button.addEventListener("click", handleUnregister);
    });
  }

  async function handleUnregister(event) {
    const button = event.target;
    const activity = button.getAttribute("data-activity");
    const email = button.getAttribute("data-email");

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/unregister?email=${encodeURIComponent(email)}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        updateActivityView();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to unregister. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error unregistering:", error);
    }
  }

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        updateActivityView();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  searchInput.addEventListener("input", (event) => {
    currentSearch = event.target.value;
    updateActivityView();
  });

  categoryFilter.addEventListener("change", (event) => {
    currentCategory = event.target.value;
    updateActivityView();
  });

  sortSelect.addEventListener("change", (event) => {
    currentSort = event.target.value;
    updateActivityView();
  });

  function updateActivityView() {
    renderActivities(getFilteredActivities());
  }

  fetchActivities();
});
