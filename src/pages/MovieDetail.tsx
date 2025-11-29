import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Calendar, Clock, Star, Play, Ticket } from "lucide-react";
import Navbar from "@/components/Navbar";
import { Skeleton } from "@/components/ui/skeleton";
import ReviewSection from "@/components/ReviewSection";
import { useAuth } from "@/contexts/AuthContext";

interface Movie {
  id: string;
  title: string;
  poster_url: string | null;
  trailer_url: string | null;
  synopsis: string | null;
  genre: string[];
  language: string;
  duration: number;
  release_date: string;
  movie_cast: string[] | null;
  movie_crew: string[] | null;
}

interface Showtime {
  id: string;
  show_date: string;
  show_time: string;
  price: number;
  available_seats: number;
  theater: {
    name: string;
    location: string;
    city: string;
  };
}

export default function MovieDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [showtimes, setShowtimes] = useState<Showtime[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchMovieDetails();
      fetchShowtimes();
    }
  }, [id]);

  const fetchMovieDetails = async () => {
    const { data, error } = await supabase
      .from("movies")
      .select("*")
      .eq("id", id)
      .single();

    if (!error && data) {
      setMovie(data);
    }
    setLoading(false);
  };

  const fetchShowtimes = async () => {
    const { data, error } = await supabase
      .from("showtimes")
      .select(`
        *,
        theater:theaters(name, location, city)
      `)
      .eq("movie_id", id)
      .gte("show_date", new Date().toISOString().split("T")[0])
      .order("show_date")
      .order("show_time");

    if (!error && data) {
      setShowtimes(data as any);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <Skeleton className="h-[500px] w-full" />
        </div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <p>Movie not found</p>
        </div>
      </div>
    );
  }

  const groupedShowtimes = showtimes.reduce((acc, showtime) => {
    const date = showtime.show_date;
    if (!acc[date]) acc[date] = [];
    acc[date].push(showtime);
    return acc;
  }, {} as Record<string, Showtime[]>);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <Card className="overflow-hidden card-elevated sticky top-20">
              {movie.poster_url ? (
                <img
                  src={movie.poster_url}
                  alt={movie.title}
                  className="w-full aspect-[2/3] object-cover"
                />
              ) : (
                <div className="w-full aspect-[2/3] bg-secondary flex items-center justify-center">
                  <span className="text-muted-foreground">No poster</span>
                </div>
              )}
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div>
              <h1 className="text-5xl font-bold mb-4">{movie.title}</h1>
              <div className="flex flex-wrap gap-2 mb-4">
                {movie.genre.map((genre) => (
                  <Badge key={genre} variant="secondary">
                    {genre}
                  </Badge>
                ))}
              </div>
              <div className="flex items-center gap-6 text-muted-foreground">
                <div className="flex items-center">
                  <Clock className="w-4 h-4 mr-2" />
                  {movie.duration} min
                </div>
                <div className="flex items-center">
                  <Calendar className="w-4 h-4 mr-2" />
                  {new Date(movie.release_date).toLocaleDateString()}
                </div>
                <span>{movie.language}</span>
              </div>
            </div>

            {movie.trailer_url && (
              <Button variant="outline" asChild>
                <a href={movie.trailer_url} target="_blank" rel="noopener noreferrer">
                  <Play className="w-4 h-4 mr-2" />
                  Watch Trailer
                </a>
              </Button>
            )}

            {movie.synopsis && (
              <Card>
                <CardHeader>
                  <CardTitle>Synopsis</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{movie.synopsis}</p>
                </CardContent>
              </Card>
            )}

            {movie.movie_cast && movie.movie_cast.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Cast</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {movie.movie_cast.map((actor) => (
                      <Badge key={actor} variant="outline">
                        {actor}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Separator />

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Ticket className="w-5 h-5 mr-2 text-primary" />
                  Book Tickets
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(groupedShowtimes).map(([date, times]) => (
                  <div key={date} className="space-y-2">
                    <h3 className="font-semibold">
                      {new Date(date).toLocaleDateString("en-US", {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                      })}
                    </h3>
                    {times.map((showtime) => (
                      <div
                        key={showtime.id}
                        className="flex items-center justify-between p-3 bg-secondary rounded-lg"
                      >
                        <div>
                          <p className="font-medium">{showtime.theater.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {showtime.theater.location}, {showtime.theater.city}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="font-medium">
                              {showtime.show_time.slice(0, 5)}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              ₹{showtime.price}
                            </p>
                          </div>
                          {user ? (
                            <Button size="sm" asChild>
                              <Link to={`/booking/${showtime.id}`}>Book</Link>
                            </Button>
                          ) : (
                            <Button size="sm" asChild>
                              <Link to="/auth">Sign In</Link>
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
                {Object.keys(groupedShowtimes).length === 0 && (
                  <p className="text-muted-foreground text-center py-4">
                    No showtimes available at the moment.
                  </p>
                )}
              </CardContent>
            </Card>

            <Separator />

            <ReviewSection movieId={movie.id} />
          </div>
        </div>
      </div>
    </div>
  );
}