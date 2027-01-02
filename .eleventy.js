const dayjs = require('dayjs');
const advancedFormat = require('dayjs/plugin/advancedFormat');
const isSameOrAfter = require('dayjs/plugin/isSameOrAfter');
const isSameOrBefore = require('dayjs/plugin/isSameOrBefore');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');
const customParseFormat = require('dayjs/plugin/customParseFormat');
const fs = require('fs');
const path = require('path');
const markdownIt = require('markdown-it');
const md = markdownIt({ html: true, linkify: true });

dayjs.extend(advancedFormat);
dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(customParseFormat);

module.exports = function (eleventyConfig) {
  // Load site data for timezone and date format
  const siteData = JSON.parse(fs.readFileSync('./src/_data/site.json', 'utf8'));
  const SITE_TIMEZONE = siteData.timezone || 'Australia/Sydney';
  const DEFAULT_DATE_FORMAT = siteData.dateFormat || 'dddd, Do MMMM YYYY';

  // Helper: parse an event time string (e.g. "9:00 PM", "21:00") combined with a
  // YYYY-MM-DD date string into a dayjs object in the site timezone.
  // The time is parsed here rather than by dayjs: dayjs.tz() without a format
  // ignores AM/PM ("8:30 PM" came out as 9:30 am), and with a format it is
  // lenient ("4:00PM" came out as 4 am). Returns null for anything unrecognised.
  function parseEventDateTime(dateStr, timeStr) {
    if (!timeStr) return null;
    const t = timeStr.toString().trim().toLowerCase();
    let hours, minutes;
    let m = t.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*([ap])\.?m\.?$/);
    if (m) {
      // 12-hour: "9:00 PM", "4:00PM", "7pm", "9.30 am"
      hours = Number(m[1]);
      minutes = Number(m[2] || 0);
      if (hours < 1 || hours > 12) return null;
      hours = (hours % 12) + (m[3] === 'p' ? 12 : 0);
    } else if ((m = t.match(/^(\d{1,2}):?(\d{2})$/))) {
      // 24-hour: "21:00", "09:15", "1400", "400"
      hours = Number(m[1]);
      minutes = Number(m[2]);
    } else {
      return null;
    }
    if (hours > 23 || minutes > 59) return null;
    const hhmm = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    const combined = dayjs.tz(`${dateStr} ${hhmm}`, SITE_TIMEZONE);
    return combined.isValid() ? combined : null;
  }

  // Helper function to get event end date/time (used to decide if an event is still upcoming).
  // - Events with an endTime disappear 1 hour after that end time.
  // - Events with no endTime (or no startTime) disappear at the end of the day in the
  //   site timezone (i.e. they stay visible all day on eventDate and vanish at midnight).
  function getEventEndDateTime(event) {
    if (!event.data.eventDate) return null;

    try {
      const dateStr = dayjs(event.data.eventEndDate || event.data.eventDate).format('YYYY-MM-DD');
      const eventDateTz = dayjs.tz(dateStr, SITE_TIMEZONE);

      if (!eventDateTz.isValid()) {
        console.warn(`Invalid eventDate for event: ${event.data.title || 'Unknown'} - ${event.data.eventDate}`);
        return null;
      }

      if (event.data.endTime) {
        const endTime = parseEventDateTime(dateStr, event.data.endTime);
        if (endTime) {
          // Grace period: keep the event visible for 1 hour after it ends
          return endTime.add(1, 'hour');
        }
        console.warn(`Invalid endTime for event: ${event.data.title || 'Unknown'} - ${event.data.endTime}`);
      }

      // No endTime (or unparseable): vanish at midnight in the site timezone
      return eventDateTz.endOf('day');
    } catch (err) {
      console.warn(`Error parsing date for event: ${event.data.title || 'Unknown'} - ${err.message}`);
      return null;
    }
  }

  // Helper: get event start date/time (used only for sorting same-day events).
  // Falls back to start-of-day when no startTime is set.
  function getEventStartDateTime(event) {
    if (!event.data.eventDate) return null;
    try {
      const dateStr = dayjs(event.data.eventDate).format('YYYY-MM-DD');
      if (event.data.startTime) {
        const startTime = parseEventDateTime(dateStr, event.data.startTime);
        if (startTime) return startTime;
      }
      return dayjs.tz(dateStr, SITE_TIMEZONE).startOf('day');
    } catch (err) {
      return null;
    }
  }

  // Sort comparators that order by eventDate first, then by startTime on the same day.
  function sortEventsAsc(a, b) {
    const dateDiff = new Date(a.data.eventDate) - new Date(b.data.eventDate);
    if (dateDiff !== 0) return dateDiff;
    const startA = getEventStartDateTime(a);
    const startB = getEventStartDateTime(b);
    if (startA && startB) return startA.valueOf() - startB.valueOf();
    return 0;
  }

  function sortEventsDesc(a, b) {
    return sortEventsAsc(b, a);
  }

  //admin is left unprocessed and copied to site
  eleventyConfig.ignores.add("src/admin/index.html");
  eleventyConfig.ignores.add("src/admin/**/*.html");
  eleventyConfig.addPassthroughCopy("src/admin");

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy("_redirects");
  eleventyConfig.addPassthroughCopy({ "src/robots.txt": "robots.txt" });

  // Make README.md available as global data for the under-the-hood page
  eleventyConfig.addGlobalData('readmeContent', function() {
    return fs.readFileSync('./README.md', 'utf8');
  });

  // Gallery images reader
  eleventyConfig.addGlobalData('galleries', function() {
    const galleries = {};
    
    function scanGalleryDirectory(dirPath, filterPrefix = null) {
      const fullPath = path.join(__dirname, 'src', dirPath);
      
      try {
        if (!fs.existsSync(fullPath)) {
          console.log(`Gallery directory not found: ${dirPath}`);
          return [];
        }
        
        const files = fs.readdirSync(fullPath);
        const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
        
        let images = files.filter(file => {
          const ext = path.extname(file).toLowerCase();
          return imageExtensions.includes(ext);
        });
        
        // Filter by prefix if provided (e.g., 'gallery-')
        if (filterPrefix) {
          images = images.filter(file => file.startsWith(filterPrefix));
        }
        
        images.sort();
        
        if (images.length === 0) {
          console.log(`No images found in ${dirPath}${filterPrefix ? ' with prefix "' + filterPrefix + '"' : ''}`);
        } else {
          console.log(`Found ${images.length} images in ${dirPath}${filterPrefix ? ' with prefix "' + filterPrefix + '"' : ''}`);
        }
        
        return images;
      } catch (error) {
        console.error(`Error reading gallery directory ${dirPath}:`, error.message);
        return [];
      }
    }
    
    // Register a gallery path scanner
    galleries.scan = function(dirPath, filterPrefix = null) {
      const key = dirPath + (filterPrefix || '');
      if (!galleries[key]) {
        galleries[key] = scanGalleryDirectory(dirPath, filterPrefix);
      }
      return galleries[key];
    };
    
    return galleries;
  });

  // All events (sorted by date ascending)
  eleventyConfig.addCollection("events", function (collectionApi) {
    return collectionApi.getFilteredByGlob("src/events/*.md")
      .sort(sortEventsAsc);
  });

  eleventyConfig.addCollection("posts", function (collectionApi) {
    return collectionApi.getFilteredByGlob("src/posts/*.md")
      .sort((a, b) => new Date(b.data.postDate) - new Date(a.data.postDate));
  });

  // Upcoming events (event hasn't ended yet)
  eleventyConfig.addCollection("upcomingEvents", function (collectionApi) {
    const now = dayjs().tz(SITE_TIMEZONE);
    return collectionApi.getFilteredByGlob("src/events/*.md")
      .filter(e => {
        const endDateTime = getEventEndDateTime(e);
        return endDateTime && endDateTime.isAfter(now);
      })
      .sort(sortEventsAsc);
  });

  // Upcoming events that can be joined online (have a joinUrl), reduced to what
  // the "live now" bar and /join need. Times are absolute instants (ISO, UTC)
  // so the browser can decide "is it on now?" without knowing the site timezone.
  // Events without a parseable start and end are skipped: a bar that shows at
  // the wrong time is worse than no bar.
  eleventyConfig.addCollection("onlineEvents", function (collectionApi) {
    const now = dayjs().tz(SITE_TIMEZONE);
    return collectionApi.getFilteredByGlob("src/events/*.md")
      .filter(e => e.data.joinUrl)
      .map(e => {
        const joinUrl = String(e.data.joinUrl).trim();
        if (!/^https:\/\//.test(joinUrl)) {
          console.warn(`joinUrl must be https: ${e.data.title || e.inputPath} - ${joinUrl}`);
          return null;
        }
        const dateStr = dayjs(e.data.eventDate).format('YYYY-MM-DD');
        // joinStartTime/joinEndTime cover events where only part of the day is
        // online (e.g. a hybrid evening session after an in-person afternoon).
        const start = parseEventDateTime(dateStr, e.data.joinStartTime || e.data.startTime);
        const end = parseEventDateTime(dateStr, e.data.joinEndTime || e.data.endTime);
        if (!start || !end || !end.isAfter(start)) {
          console.warn(`onlineEvents: needs a valid startTime and endTime: ${e.data.title || e.inputPath}`);
          return null;
        }
        if (!end.isAfter(now)) return null;
        return {
          title: e.data.title,
          url: e.url,
          joinUrl,
          start: start.toISOString(),
          end: end.toISOString(),
          when: `${start.format('ddd D MMM, h:mm a')}–${end.format('h:mm a')}`,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.start.localeCompare(b.start));
  });

  // Past events (event has ended)
  eleventyConfig.addCollection("pastEvents", function (collectionApi) {
    const now = dayjs().tz(SITE_TIMEZONE);
    return collectionApi.getFilteredByGlob("src/events/*.md")
      .filter(e => {
        const endDateTime = getEventEndDateTime(e);
        return endDateTime && endDateTime.isSameOrBefore(now);
      })
      .sort(sortEventsDesc);
  });

  // Featured events
  eleventyConfig.addCollection("featuredEvents", function (collectionApi) {
    return collectionApi.getFilteredByGlob("src/events/*.md")
      .filter(e => e.data.featured === true)
      .sort(sortEventsAsc);
  });

  // Featured posts
  eleventyConfig.addCollection("featuredPosts", function (collectionApi) {
    return collectionApi.getFilteredByGlob("src/posts/*.md")
      .filter(p => p.data.featured === true)
      .sort((a, b) => new Date(b.data.postDate) - new Date(a.data.postDate));
  });

  // Preview events - upcoming only (excluding featured)
  eleventyConfig.addCollection("previewEvents", function (collectionApi) {
    const now = dayjs().tz(SITE_TIMEZONE);
    return collectionApi.getFilteredByGlob("src/events/*.md")
      .filter(e => {
        const endDateTime = getEventEndDateTime(e);
        return endDateTime && 
               endDateTime.isAfter(now) &&
               e.data.featured !== true;
      })
      .sort(sortEventsAsc)
      .slice(0, 3);
  });

  // Preview events - upcoming only (including featured)
  eleventyConfig.addCollection("previewEventsAll", function (collectionApi) {
    const now = dayjs().tz(SITE_TIMEZONE);
    return collectionApi.getFilteredByGlob("src/events/*.md")
      .filter(e => {
        const endDateTime = getEventEndDateTime(e);
        return endDateTime && endDateTime.isAfter(now);
      })
      .sort(sortEventsAsc)
      .slice(0, 3);
  });

  // Preview events - combined past and upcoming (excluding featured)
  eleventyConfig.addCollection("previewEventsCombined", function (collectionApi) {
    const now = dayjs().tz(SITE_TIMEZONE);
    const allEvents = collectionApi.getFilteredByGlob("src/events/*.md")
      .filter(e => e.data.eventDate && e.data.featured !== true);
    
    const upcoming = allEvents
      .filter(e => {
        const endDateTime = getEventEndDateTime(e);
        return endDateTime && endDateTime.isAfter(now);
      })
      .sort(sortEventsAsc)
      .slice(0, 2);
    
    const past = allEvents
      .filter(e => {
        const endDateTime = getEventEndDateTime(e);
        return endDateTime && endDateTime.isSameOrBefore(now);
      })
      .sort(sortEventsDesc)
      .slice(0, 1);
    
    return [...upcoming, ...past];
  });

  // Preview events - combined past and upcoming (including featured)
  eleventyConfig.addCollection("previewEventsCombinedAll", function (collectionApi) {
    const now = dayjs().tz(SITE_TIMEZONE);
    const allEvents = collectionApi.getFilteredByGlob("src/events/*.md")
      .filter(e => e.data.eventDate);
    
    const upcoming = allEvents
      .filter(e => {
        const endDateTime = getEventEndDateTime(e);
        return endDateTime && endDateTime.isAfter(now);
      })
      .sort(sortEventsAsc)
      .slice(0, 2);
    
    const past = allEvents
      .filter(e => {
        const endDateTime = getEventEndDateTime(e);
        return endDateTime && endDateTime.isSameOrBefore(now);
      })
      .sort(sortEventsDesc)
      .slice(0, 1);
    
    return [...upcoming, ...past];
  });

  // Preview events - past only (excluding featured)
  eleventyConfig.addCollection("previewPastEvents", function (collectionApi) {
    const now = dayjs().tz(SITE_TIMEZONE);
    return collectionApi.getFilteredByGlob("src/events/*.md")
      .filter(e => {
        const endDateTime = getEventEndDateTime(e);
        return endDateTime && 
               endDateTime.isSameOrBefore(now) &&
               e.data.featured !== true;
      })
      .sort(sortEventsDesc)
      .slice(0, 3);
  });

  // Preview events - past only (including featured)
  eleventyConfig.addCollection("previewPastEventsAll", function (collectionApi) {
    const now = dayjs().tz(SITE_TIMEZONE);
    return collectionApi.getFilteredByGlob("src/events/*.md")
      .filter(e => {
        const endDateTime = getEventEndDateTime(e);
        return endDateTime && endDateTime.isSameOrBefore(now);
      })
      .sort(sortEventsDesc)
      .slice(0, 3);
  });

  // Preview events - upcoming only (excluding featured) - duplicate for consistency
  eleventyConfig.addCollection("previewUpcomingEvents", function (collectionApi) {
    const now = dayjs().tz(SITE_TIMEZONE);
    return collectionApi.getFilteredByGlob("src/events/*.md")
      .filter(e => {
        const endDateTime = getEventEndDateTime(e);
        return endDateTime && 
               endDateTime.isAfter(now) &&
               e.data.featured !== true;
      })
      .sort(sortEventsAsc)
      .slice(0, 3);
  });

  // Preview events - upcoming only (including featured) - duplicate for consistency
  eleventyConfig.addCollection("previewUpcomingEventsAll", function (collectionApi) {
    const now = dayjs().tz(SITE_TIMEZONE);
    return collectionApi.getFilteredByGlob("src/events/*.md")
      .filter(e => {
        const endDateTime = getEventEndDateTime(e);
        return endDateTime && endDateTime.isAfter(now);
      })
      .sort(sortEventsAsc)
      .slice(0, 3);
  });

  // Preview posts (excluding featured by default)
  eleventyConfig.addCollection("previewPosts", function (collectionApi) {
    return collectionApi.getFilteredByGlob("src/posts/*.md")
      .filter(p => p.data.featured !== true) // hide featured
      .sort((a, b) => new Date(b.data.postDate) - new Date(a.data.postDate))
      .slice(0, 3);
  });

  // Preview posts (including featured)
  eleventyConfig.addCollection("previewPostsAll", function (collectionApi) {
    return collectionApi.getFilteredByGlob("src/posts/*.md")
      .sort((a, b) => new Date(b.data.postDate) - new Date(a.data.postDate))
      .slice(0, 3);
  });

  // Consolidated galleries - all events and posts with gallery property, sorted by date (most recent first)
  // Each entry includes scanned image filenames for use in the all-images gallery
  eleventyConfig.addCollection("consolidatedGalleries", function (collectionApi) {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];

    function scanDir(dirPath) {
      const cleanPath = dirPath.replace(/^\//, '');
      const fullPath = path.join(__dirname, 'src', cleanPath);
      try {
        if (!fs.existsSync(fullPath)) return [];
        return fs.readdirSync(fullPath)
          .filter(f => imageExtensions.includes(path.extname(f).toLowerCase()))
          .sort();
      } catch { return []; }
    }

    const events = collectionApi.getFilteredByGlob("src/events/*.md")
      .filter(e => e.data.gallery)
      .map(e => {
        const galleryPath = e.data.gallery.replace(/^\//, '');
        return {
          date: new Date(e.data.eventDate),
          type: 'event',
          pageTitle: e.data.title,
          gallery: galleryPath,
          url: e.url,
          images: scanDir(galleryPath)
        };
      });
    
    const posts = collectionApi.getFilteredByGlob("src/posts/*.md")
      .filter(p => p.data.gallery)
      .map(p => {
        const galleryPath = p.data.gallery.replace(/^\//, '');
        return {
          date: new Date(p.data.postDate),
          type: 'post',
          pageTitle: p.data.title,
          gallery: galleryPath,
          url: p.url,
          images: scanDir(galleryPath)
        };
      });
    
    const sorted = [...events, ...posts].sort((a, b) => b.date - a.date);
    const folder = entry => entry.gallery.replace(/\/+$/, '');
    return sorted.filter((entry, i) =>
      !sorted.slice(i + 1).some(older => folder(older) === folder(entry)));
  });

  // Date formatting filter - uses site.json dateFormat as default
  eleventyConfig.addFilter("formatDate", function (dateInput, format) {
    if (!dateInput) return '';
    try {
      // Use provided format, or fall back to site default
      const dateFormat = format || DEFAULT_DATE_FORMAT;
      const parsed = dayjs(dateInput);
      return parsed.isValid() ? parsed.format(dateFormat) : String(dateInput);
    } catch (err) {
      console.warn(`Error formatting date: ${dateInput} - ${err.message}`);
      return String(dateInput);
    }
  });

  eleventyConfig.addFilter("thumbnail", function (src, width = 480) {
    if (!process.env.NETLIFY) return src;
    const url = encodeURIComponent(src.replace(/\/{2,}/g, '/'));
    return `/.netlify/images?url=${url}&w=${width}&q=75`;
  });

  // Concat filter for Nunjucks
  eleventyConfig.addFilter("concat", function (arr1, arr2) {
    if (!Array.isArray(arr1)) arr1 = [];
    if (!Array.isArray(arr2)) arr2 = [];
    return arr1.concat(arr2);
  });

  // Check if rendered content already contains a manually placed gallery
  eleventyConfig.addFilter("hasGallery", function(content) {
    return content && content.includes('<div class="gallery">');
  });

  // Strip leading slash from a path
  eleventyConfig.addFilter("stripLeadingSlash", function(str) {
    return str ? str.replace(/^\//, '') : str;
  });

  // JSON stringify filter
  eleventyConfig.addFilter("jsonify", function(value) {
    return JSON.stringify(value);
  });

  // JSON safe to inline in a <script> block: escaping "<" means no value can
  // close the script tag early.
  eleventyConfig.addFilter("scriptJson", function(value) {
    return JSON.stringify(value).replace(/</g, '\\u003c');
  });

  // Markdown filter for rendering README content
  eleventyConfig.addFilter("markdown", function(content) {
    return md.render(content);
  });

  return {
    dir: {
      input: "src",
      includes: "_includes",
      layouts: "_includes/layouts",
      data: "_data",
      output: "_site"
    },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk"
  };
};