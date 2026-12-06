import { useEffect, useState } from "react";
import { Text } from "react-native";
import { api, unwrapApiPayload } from "../../api/client";
import { Card, Screen } from "../../components/UI";
import { colors, fontSize, rs } from "../../constants/theme";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

export default function BlogDetailScreen({ route }) {
  const { slug, title } = route.params;
  const cacheKey = `blog_detail_${slug}`;
  const [blog, setBlog] = useState(() => getScreenCache(cacheKey, null));
  const [hasLoaded, setHasLoaded] = useState(() => getScreenCache(cacheKey) !== null);

  useEffect(() => {
    let active = true;
    api
      .get(`/blogs/${slug}`)
      .then((response) => {
        if (!active) return;
        const payload = unwrapApiPayload(response);
        const nextBlog = payload.blog || null;
        setScreenCache(cacheKey, nextBlog);
        setBlog(nextBlog);
      })
      .catch(() => {
        if (active && !getScreenCache(cacheKey)) setBlog(null);
      })
      .finally(() => {
        if (active) setHasLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [slug, cacheKey]);

  return (
    <Screen title={blog?.title || title} subtitle={blog?.excerpt || ""}>
      <Card>
        <Text style={{ color: colors.muted, fontSize: fontSize.base, lineHeight: rs(22) }}>
          {blog?.content || (hasLoaded ? "Article not found." : "")}
        </Text>
      </Card>
    </Screen>
  );
}
