import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, MapPin, Ticket } from "lucide-react";
import Navbar from "@/components/Navbar";

interface Booking {
  id: string;
  booking_date: string | null;
  total_price: number;
  seats: string[];
  booking_status: string | null;
  showtime: {
    show_date: string;
    show_time: string;
    movie: {
      title: string;
      poster_url: string | null;
    };
    theater: {
      name: string;
      location: string;
      city: string;
    };
  };
}

export default function MyBookings() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate("/auth");
      return;
    }
    fetchBookings();
  }, [user]);

  const fetchBookings = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("bookings")
      .select(`
        *,
        showtime:showtimes(
          show_date,
          show_time,
          movie:movies(title, poster_url),
          theater:theaters(name, location, city)
        )
      `)
      .eq("user_id", user.id)
      .order("booking_date", { ascending: false });

    if (!error && data) {
      setBookings(data as any);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <h1 className="text-5xl font-bold mb-8">My Bookings</h1>

        {loading ? (
          <p>Loading your bookings...</p>
        ) : bookings.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Ticket className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground text-lg">
                You haven't made any bookings yet.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <Card key={booking.id} className="card-elevated">
                <CardContent className="p-6">
                  <div className="flex gap-6">
                    {booking.showtime.movie.poster_url && (
                      <img
                        src={booking.showtime.movie.poster_url}
                        alt={booking.showtime.movie.title}
                        className="w-32 h-48 object-cover rounded-lg"
                      />
                    )}
                    <div className="flex-1 space-y-4">
                      <div>
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="font-bold text-2xl">
                            {booking.showtime.movie.title}
                          </h3>
                          <Badge
                            variant={
                              booking.booking_status === "confirmed"
                                ? "default"
                                : "secondary"
                            }
                          >
                            {booking.booking_status}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-4 text-muted-foreground">
                          <div className="flex items-center">
                            <Calendar className="w-4 h-4 mr-2" />
                            {new Date(booking.showtime.show_date).toLocaleDateString(
                              "en-US",
                              {
                                weekday: "long",
                                month: "long",
                                day: "numeric",
                                year: "numeric",
                              }
                            )}
                          </div>
                          <div className="flex items-center">
                            <Clock className="w-4 h-4 mr-2" />
                            {booking.showtime.show_time.slice(0, 5)}
                          </div>
                          <div className="flex items-center">
                            <MapPin className="w-4 h-4 mr-2" />
                            {booking.showtime.theater.name},{" "}
                            {booking.showtime.theater.city}
                          </div>
                        </div>
                      </div>

                      <div>
                        <p className="text-sm font-medium mb-2">Seats:</p>
                        <div className="flex flex-wrap gap-2">
                          {booking.seats.map((seat) => (
                            <Badge key={seat} variant="outline">
                              {seat}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t border-border">
                        <div className="text-sm text-muted-foreground">
                          Booked on:{" "}
                          {booking.booking_date
                            ? new Date(booking.booking_date).toLocaleDateString()
                            : "N/A"}
                        </div>
                        <div className="text-xl font-bold">
                          ₹{booking.total_price}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}