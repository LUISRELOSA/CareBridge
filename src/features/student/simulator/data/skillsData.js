import oralFeeding from "./skills/oralFeeding.json";
import takingVitalSigns from "./skills/takingVitalSigns.json";
import occupiedBedMaking from "./skills/occupiedBedMaking.json";
import unoccupiedBedMaking from "./skills/unoccupiedBedMaking.json";
import assistInAmbulation from "./skills/assistInAmbulation.json";
import clientDangle from "./skills/clientDangle.json";
import completeBedBath from "./skills/completeBedBath.json";
import tubBathOrShower from "./skills/tubBathOrShower.json";
import clientCommode from "./skills/clientCommode.json";
import femalePerinealCare from "./skills/femalePerinealCare.json";
import malePerinealCare from "./skills/malePerinealCare.json";
import prescribedMedications from "./skills/prescribedMedications.json";
import dryNonsterileDressing from "./skills/dryNonsterileDressing.json";

export const skills = [oralFeeding, takingVitalSigns, occupiedBedMaking, unoccupiedBedMaking, assistInAmbulation, clientDangle, completeBedBath, tubBathOrShower, clientCommode, femalePerinealCare, malePerinealCare, prescribedMedications, dryNonsterileDressing];
export const stations = [
  {
    "id": 1,
    "title": "Assist in Feeding the Client",
    "minutes": 10
  },
  {
    "id": 2,
    "title": "Monitor and Record Vital Signs, Bed Setting and Ambulation",
    "minutes": 20
  },
  {
    "id": 3,
    "title": "Personal Hygiene, Toileting and Perineal Care",
    "minutes": 12
  },
  {
    "id": 4,
    "title": "Assist with Prescribed Medications",
    "minutes": 3
  },
  {
    "id": 5,
    "title": "Specialty Care Procedures",
    "minutes": 5
  },
  {
    "id": 6,
    "title": "Emergency Care",
    "minutes": 5
  },
  {
    "id": 7,
    "title": "Post-Activities (Care Plan)",
    "minutes": 10
  }
];
