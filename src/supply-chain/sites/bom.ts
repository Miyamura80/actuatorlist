import { type Site, hq } from "./types";

// Headquarters of the companies /bom adds (companies/bom.ts). City centres.
// Renishaw's is in ./precision.

export const BOM_SITES: Site[] = [
    hq("cmsemicon-shenzhen", {
        companyId: "cmsemicon",
        name: "Cmsemicon headquarters, Shenzhen",
        country: "CN",
        admin1: "Guangdong",
        lat: 22.54,
        lon: 114.06,
        sources: ["dealroom-cmsemicon"],
    }),
    hq("gigadevice-hq", {
        companyId: "gigadevice",
        name: "GigaDevice headquarters, Beijing",
        country: "CN",
        admin1: "Beijing",
        lat: 39.9,
        lon: 116.4,
        sources: ["futunn-gigadevice"],
    }),
    hq("novosense-hq", {
        companyId: "novosense",
        name: "NOVOSENSE headquarters, Suzhou",
        country: "CN",
        admin1: "Jiangsu",
        lat: 31.3,
        lon: 120.62,
        sources: ["stockanalysis-novosense"],
    }),
    hq("jiejie-micro-hq", {
        companyId: "jiejie-micro",
        name: "JieJie Microelectronics headquarters, Qidong",
        country: "CN",
        admin1: "Jiangsu",
        lat: 31.81,
        lon: 121.66,
        sources: ["futunn-jiejie"],
    }),
    hq("infineon-hq", {
        companyId: "infineon",
        name: "Infineon headquarters, Neubiberg",
        country: "DE",
        admin1: "Bavaria",
        lat: 48.08,
        lon: 11.66,
        sources: ["stockanalysis-infineon"],
    }),
    hq("ams-osram-hq", {
        companyId: "ams-osram",
        name: "ams OSRAM headquarters, Premstätten",
        country: "AT",
        admin1: "Styria",
        lat: 46.97,
        lon: 15.4,
        sources: ["stockanalysis-ams-osram"],
    }),
];
