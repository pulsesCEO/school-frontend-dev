export function getSidebarItems(componentMap, role) {
  const hasStudent = componentMap.includes("StudentManagement");
  const hasAccount = componentMap.includes("Account");
  const hasExam = componentMap.includes("Exam");

  const sidebarItemsHm = [];
  const sidebarItemsClerk = [];
  const sidebarItemsTeacher = [];

  if (role === "HEADMASTER") {
    if (hasStudent) {
      sidebarItemsHm.push({
        mainMenu: ["School", "Class", "Staff"],
      });
    } else {
      sidebarItemsHm.push({
        mainMenu: ["School", "Staff"],
      });
    }
  } else {
    if (hasStudent) {
      sidebarItemsHm.push({
        mainMenu: ["School", "Class", "Staff"],
      });

      sidebarItemsClerk.push({
        mainMenu: [
          "Student",
          "Classes",
          "Add Academic New Students",
          "List Of Students",
          "Change Class Teacher",
          "Mark Holiday",
          "Search Student",
          "general Ragister"
        ],
      });

      sidebarItemsTeacher.push({
        mainMenu: [
          "Attendance",
          "Update year",
          "Catlog Cover Page",
          "Daily Attendance Report",
          "Monthly Attendance Report",
        ],
      });
    }

    if (hasAccount) {
      // sidebarItemsTeacher.push({ mainMenu: ["School", "Staff"] });
      sidebarItemsClerk.push({
        account: [
          "Dashboard",
          "Bank",
          "Opening Balance",
          "Customer",
          "Head",
          "Sub Head",
          "Account Type",
          "Annexure Mapping",
          "Account Reports",
        ],
      });
    }

    if (hasExam) {
      sidebarItemsClerk.push({
        exam: ["Schedule", "Fees"],
      });
    }
  }

  return {
    sidebarItemsHm,
    sidebarItemsClerk,
    sidebarItemsTeacher,
  };
}
