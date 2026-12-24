export const GD_RELEASE = "2013-08-13";

/** AAAA-MM-DD en hora local. */
export const toDay = (date: Date) => date.toLocaleDateString("sv");

export const today = () => toDay(new Date());
