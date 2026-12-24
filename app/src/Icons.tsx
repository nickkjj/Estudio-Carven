import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { config } from "@fortawesome/fontawesome-svg-core";
import {
  faClock,
  faSun,
  faMoon,
  faArrowRight,
  faArrowLeft,
  faArrowDown,
  faArrowUpRightFromSquare,
  faCalendarCheck,
  faCheck,
  faPlus,
  faXmark,
  faBars,
  faCircleCheck,
  faLock,
  faList,
  faChevronDown,
} from "@fortawesome/free-solid-svg-icons";
import { faInstagram } from "@fortawesome/free-brands-svg-icons";
import "@fortawesome/fontawesome-svg-core/styles.css";

config.autoAddCss = false;
const icons = {
  clock: faClock,
  instagram: faInstagram,
  sun: faSun,
  moon: faMoon,
  arrow: faArrowRight,
  left: faArrowLeft,
  down: faArrowDown,
  external: faArrowUpRightFromSquare,
  calendar: faCalendarCheck,
  check: faCheck,
  plus: faPlus,
  close: faXmark,
  menu: faBars,
  available: faCircleCheck,
  lock: faLock,
  list: faList,
  chevron: faChevronDown,
};

export function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <FontAwesomeIcon
      icon={icons[name]}
      className="app-icon"
      aria-hidden="true"
      focusable="false"
    />
  );
}
