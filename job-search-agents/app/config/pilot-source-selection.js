export const PILOT_COMPANY_SOURCE_URLS = [
  "https://www.axacolpatria.co/haz-match-con-nosotros",
  "https://www.linkedin.com/company/banco-de-bogota/jobs/",
  "https://trabajaconnosotros.fundaciongruposocial.co/",
  "https://www.careers.jnj.com/",
  "https://jobs.citi.com/location/colombia/27866/3686110/2",
  "https://jobs.gsk.com/",
  "https://www.santander.com.co/pg/empleo.html",
  "https://www.chubb.com/co-es/trabaja-con-nosotros/desarrolla-tu-carrera-en-chubb.html",
  "https://www.pisa.com.mx/reclutamiento",
  "https://www.avvillas.com.co/trabaja-con-nosotros",
  "https://jobs.scotiabank.com/",
  "https://www.baxter.com/careers",
  "https://jobs.takeda.com/",
  "https://www.metlife.com.co/",
  "https://www.fresenius-kabi.com/work-with-us/jobs",
];

const pilotCompanyUrlSet = new Set(PILOT_COMPANY_SOURCE_URLS);

export function selectPilotSources(allSources) {
  return allSources.filter((source) => {
    if (source.sourceFamily === "platform") {
      return true;
    }

    return pilotCompanyUrlSet.has(source.url);
  });
}
