// Each record represents one published decision, programme or administrative source.
// Display strings preserve the publisher's precision, comparator and reporting period.
export const fieldCases = [
  {
    id: "esure-bonnet",
    title: "A bonnet was holding up a Range Rover repair",
    organisation: "esure and SYNETIQ",
    year: "2022",
    type: "Single repair",
    sourceType: "Recycler case study with a statement from the insurer",
    outcome: "Supplier reports a grade A bonnet sourced and dispatched",
    scope:
      "One UK customer repair described by the insurer and recycler. The supplier published the case on 28 March 2022.",
    measures: [
      {
        label: "Dispatch after sourcing",
        value: "Same day",
        unit: "",
        denominator: "One recovered bonnet sent to the repairer.",
      },
      {
        label: "Price relative to new",
        value: "<50",
        unit: "%",
        denominator:
          "The insurer compared the quoted price of this bonnet with a new bonnet.",
      },
      {
        label: "Recorded condition",
        value: "A",
        unit: "grade",
        denominator:
          "The single unit that the recycler identified and dispatched.",
      },
    ],
    finding:
      "The repairer had nearly finished the vehicle but could not source its damaged bonnet. The recycler found a suitable unit and the insurer reported that its price was less than half the new-part price.",
    question:
      "Which outstanding parts are holding up otherwise complete repairs, and what are the confirmed dispatch and receipt dates?",
    limitation:
      "The report gives neither landed prices nor mileage, emissions, a delivery timestamp or a measured reduction in total repair time.",
    sources: [
      {
        label: "SYNETIQ and esure case study",
        url: "https://www.synetiq.co.uk/casestudy/esure-and-synetiqs-mygreenparts-gets-policyholders-car-back-on-the-road/",
      },
      {
        label: "Publisher record and date",
        url: "https://www.synetiq.co.uk/wp-json/wp/v2/casestudy/1718",
      },
    ],
  },
  {
    id: "aviva-repair-authority",
    title: "A lower repair offer still needed agreement",
    organisation: "Aviva claim reviewed by the Financial Ombudsman Service",
    year: "2024–2025",
    type: "Documented claim",
    sourceType: "Published independent ombudsman decision",
    outcome: "Alternative green-parts repair did not proceed",
    scope:
      "One financed electric vehicle. Two assessments were made at different dates and a different repairer proposed the alternative route. The dates refer to the assessments.",
    measures: [
      {
        label: "Initial repair estimate",
        value: "9,444.25",
        unit: "GBP",
        denominator:
          "Whole-vehicle repair in the December 2024 engineer’s assessment.",
      },
      {
        label: "Initial market valuation",
        value: "6,826",
        unit: "GBP",
        denominator: "Value of the same car in that initial assessment.",
      },
      {
        label: "Later repair offer",
        value: "4,100",
        unit: "GBP",
        denominator:
          "Whole repair proposed by the customer’s garage, documented in March 2025.",
      },
    ],
    finding:
      "The initial assessor classed the repair as uneconomic. Another garage later offered to repair the vehicle using green parts. The finance company objected to the green-parts proposal and the customer’s wishes subsequently changed. The ombudsman upheld the complaint and recorded the financial redress that Aviva had agreed.",
    question:
      "Who can approve this particular repair route, what exactly does each estimate cover, and how will a changed decision be recorded?",
    limitation:
      "The amounts describe different proposals for the whole repair. Their difference cannot be attributed to reclaimed components or counted as a realised saving. This decision is specific to the disputed claim.",
    sources: [
      {
        label: "Financial Ombudsman Service decision DRN-5989059, pp. 3–6",
        url: "https://www.financial-ombudsman.org.uk/decision/DRN-5989059.pdf#page=3",
      },
    ],
  },
  {
    id: "ageas-donor-loop",
    title: "An insurer measures its donor-to-repair loop",
    organisation: "Ageas UK",
    year: "2024",
    type: "Insurer programme",
    sourceType: "Insurer-reported annual operations",
    outcome:
      "Ageas reports use of recovered components in completed customer repairs",
    scope:
      "Ageas UK’s 2024 programme. The source reports all green parts used for Ageas customers and separately describes the stream from its own salvaged vehicles.",
    measures: [
      {
        label: "Green parts used",
        value: "13,221",
        unit: "parts",
        denominator:
          "Components used to repair Ageas customers’ cars during 2024.",
      },
      {
        label: "Carbon saving reported",
        value: "677",
        unit: "tonnes CO₂",
        denominator:
          "Ageas’s aggregate saving from green parts used in the programme during 2024.",
      },
      {
        label: "Own donor vehicles salvaged",
        value: "8,994",
        unit: "vehicles",
        denominator:
          "Ageas-insured cars damaged beyond repair and salvaged during 2024.",
      },
      {
        label: "Own-donor parts fed back",
        value: "Nearly 5,500",
        unit: "parts",
        denominator:
          "Parts from that salvage stream used to repair other Ageas customers’ vehicles.",
      },
    ],
    finding:
      "The insurer reports its recovered supply and its end use separately. A count of donor vehicles and a count of installed components answer different operational questions.",
    question:
      "Which fields link a donor, a dismantled unit, an offer and a completed repair without counting any unit twice?",
    limitation:
      "There is no count of all part requests, eligible offers, deliveries or accepted offers in the cited figures. The carbon total has no published component-level breakdown on this page.",
    sources: [
      {
        label: "Ageas sustainable claims programme",
        url: "https://www.ageas.co.uk/about-ageas/sustainability/sustainable-operations/making-insurance-claims-more-sustainable/",
      },
    ],
  },
  {
    id: "stechford-customer-choice",
    title: "Stechford proposed testing customer choice",
    organisation: "Direct Line Group",
    year: "2022",
    type: "Host-site practice",
    sourceType: "Company announcement on 1 February 2022",
    outcome: "Trial announced when the technology centre opened",
    scope:
      "Direct Line Group’s opening announcement for its Stechford car technology centre. The investment covered the facility’s research, testing and training activities.",
    measures: [
      {
        label: "Facility investment",
        value: "2,000,000",
        unit: "GBP",
        denominator:
          "Whole Stechford technology centre, as reported at opening.",
      },
      {
        label: "Repair centres",
        value: "22",
        unit: "centres",
        denominator:
          "The group’s UK auto-repair network in the 2022 announcement.",
      },
    ],
    finding:
      "Direct Line identified offering customers green parts as one of several trials planned for the new centre. It also described using the facility to train people across the network.",
    question:
      "How would a trial log the eligible customers approached, the options explained, their decisions and the parts ultimately fitted?",
    limitation:
      "The announcement gives neither a green-parts trial budget nor results for participation, adoption, installation, carbon or savings.",
    sources: [
      {
        label: "Direct Line Stechford announcement",
        url: "https://www.aviva.com/newsroom/news-and-research-overview/news-releases/2022/02/direct-line-group-launches-new-flagship-car-technology-centre--/",
      },
    ],
  },
  {
    id: "birmingham-dismantlers",
    title: "Find potential dismantlers around the host operation",
    organisation: "Environment Agency",
    year: "2026",
    type: "Public register",
    sourceType: "Public administrative register query",
    outcome:
      "Register search returns candidate permits for a procurement investigation",
    scope:
      "England’s register of authorised end-of-life vehicle treatment facilities, queried on 3 December 2026 using the literal address search Birmingham.",
    measures: [
      {
        label: "Distinct permit references",
        value: "44",
        unit: "permits",
        denominator:
          "Unique permit records in that address-text query on the review date.",
      },
    ],
    finding:
      "The register can establish an initial pool of potential sites for supplier research. A procurement review can then ask which operators supply the required type of part and what documentation travels with each unit.",
    question:
      "Which sites can document stock, inspection, delivery and returns for parts that the pilot actually needs?",
    limitation:
      "The search uses an address string without a radius or administrative boundary. Permits are not contracted suppliers, qualified parts or available inventory. The live result can change.",
    sources: [
      {
        label: "Repeat the Birmingham permit search",
        url: "https://environment.data.gov.uk/public-register/end-of-life-vehicles/registration?address-search=Birmingham",
      },
      {
        label: "Register description and search options",
        url: "https://environment.data.gov.uk/public-register/view/search-elv",
      },
      {
        label: "Register reuse conditions",
        url: "https://environment.data.gov.uk/public-register/view/data-licence",
      },
    ],
  },
  {
    id: "uk-fleet-exposure",
    title: "Size the population that could need a part",
    organisation: "Department for Transport and DVLA",
    year: "2017 Q1–2026 Q2",
    type: "Official statistics",
    sourceType: "Quarter-end UK vehicle registration observations",
    outcome: "Four observed series of licensed-car counts",
    scope:
      "UK licensed cars grouped by four exact generic-model labels in VEH0120_UK. There are 38 quarterly observations per group. These measures show the final observed quarter, 2026 Q2.",
    measures: [
      {
        label: "Ford Fiesta",
        value: "1,259,187",
        unit: "cars",
        denominator:
          "Licensed UK cars in the FORD FIESTA generic-model group at the end of June 2026.",
      },
      {
        label: "Volkswagen Golf",
        value: "952,492",
        unit: "cars",
        denominator:
          "Licensed UK cars in VOLKSWAGEN GOLF at the same quarter end.",
      },
      {
        label: "Nissan Qashqai",
        value: "703,391",
        unit: "cars",
        denominator:
          "Licensed UK cars in NISSAN QASHQAI at the same quarter end.",
      },
      {
        label: "Land Rover Range Rover",
        value: "90,764",
        unit: "cars",
        denominator:
          "Licensed UK cars in LAND ROVER RANGE ROVER at the same quarter end, excluding Sport, Velar and Evoque.",
      },
    ],
    finding:
      "The public register statistics provide a fleet-exposure series. An insurer could link authorised claim counts by region and model to comparable exposure to investigate which vehicles generate recurring repair needs.",
    question:
      "What parts are requested per repair among the insured vehicles actually exposed to the risk?",
    limitation:
      "UK licensed fleet size cannot establish the insurer’s exposure, crash rate, exact part fitment, demand, salvage supply or uptake. The four models were selected as examples.",
    sources: [
      {
        label: "DfT/DVLA dataset, schema and suppression notes",
        url: "https://www.gov.uk/government/statistical-data-sets/vehicle-licensing-statistics-data-files",
      },
      {
        label: "Pinned Q2 2026 source CSV (41 MB)",
        url: "https://assets.publishing.service.gov.uk/media/6aad4b12086ce7c57b8186f3/df_VEH0120_UK.csv",
      },
      {
        label: "Quarterly statistical release",
        url: "https://www.gov.uk/government/statistics/vehicle-licensing-statistics-april-to-june-2026",
      },
    ],
  },
];
