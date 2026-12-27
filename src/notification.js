const notification = document.querySelector(".notification");
const notificationTitle = notification.querySelector(".notification-title");
const notificationBody = notification.querySelector(".notification-body");
const notificationClose = notification.querySelector(".notification-close");

/** Show a message, replacing the current one; status is "success", "warning" or "error". */
export const showNotification = ({ status, title, body }) => {
  notification.dataset.status = status;
  notificationTitle.textContent = title;
  notificationBody.textContent = body;
  notification.hidden = false;
};

export const hideNotification = () => {
  notification.hidden = true;
};

/** Hide a success or warning; an error stays until it is closed or the next save. */
export const hideUnlessError = () => {
  if (notification.dataset.status !== "error") hideNotification();
};

/** Log a caught error and show it, with what to do about it as `action`. */
export const reportProblem = ({ status, title, action }, err) => {
  console.error(err);
  showNotification({ status, title, body: `${action} ${err.message}` });
};

/** Show an error nothing caught. Not logged here, because the browser already does. */
const showUnexpectedError = (reason) =>
  showNotification({
    status: "error",
    title: "Something went wrong",
    body: `Reload the page. ${reason}`,
  });

notificationClose.addEventListener("click", hideNotification);
window.addEventListener("error", (e) =>
  showUnexpectedError(e.error?.message ?? e.message),
);
window.addEventListener("unhandledrejection", (e) =>
  showUnexpectedError(e.reason?.message ?? e.reason),
);
