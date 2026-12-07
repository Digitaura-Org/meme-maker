import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/** Opens new pages at the top, or at the #section in the link. Back and forward keep their position. */
const ScrollManager = () => {
  const { pathname, hash, key } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    else if (navigationType === "PUSH") window.scrollTo({ top: 0, behavior: "instant" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` re-runs this when the same link is clicked again
  }, [pathname, hash, key]);

  return null;
};

export default ScrollManager;
