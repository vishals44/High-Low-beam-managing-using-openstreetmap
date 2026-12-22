// Decides HIGH or LOW beam from OpenStreetMap tags
function decideBeam(tags) {
  if (!tags) return { beam: "LOW", reason: "No OSM tags found" };

  const road = (tags.highway || "").replace("_link", "");

  if (["motorway", "trunk", "primary"].includes(road))
    return { beam: "HIGH", reason: "Major highway detected" };
  if (["secondary", "tertiary"].includes(road))
    return { beam: "LOW", reason: "Medium highway detected" };
  if (["residential", "service", "living_street"].includes(road))
    return { beam: "LOW", reason: "Urban road detected" };
  if (tags.landuse === "forest" || tags.natural === "wood")
    return { beam: "HIGH", reason: "Forest area detected" };
  if (tags.landuse === "residential")
    return { beam: "LOW", reason: "Urban area detected" };

  return { beam: "LOW", reason: "Default safety mode" };
}

module.exports = decideBeam;